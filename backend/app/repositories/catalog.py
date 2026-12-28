"""Acceso a datos del catálogo compartido con precios por sucursal."""

from datetime import UTC, datetime

from sqlalchemy import delete, func, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.branches import BRANCHES
from app.models.branch import Branch
from app.models.catalog import CatalogMeta, Category, Product, ProductPrice
from app.schemas.admin import AdminProductUpdateIn
from app.schemas.catalog import CatalogOut, CategoryOut, PriceOut, ProductOut

_TIER_ORDER: dict[str, int] = {"lista": 0, "promocion": 1, "mayoreo": 2}


class SqlCatalogRepository:
    """Consultas y upserts del catálogo contra PostgreSQL."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_catalog(
        self, branch_id: str, include_inactive: bool = False
    ) -> CatalogOut:
        """Devuelve categorías y productos con los precios de una sucursal."""
        meta = await self._session.get(CatalogMeta, branch_id)
        updated_at = meta.updated_at if meta is not None else datetime.now(UTC)

        categories = (
            await self._session.scalars(
                select(Category).order_by(Category.sort_order, Category.name)
            )
        ).all()
        product_query = select(Product).join(Category)
        if not include_inactive:
            product_query = product_query.where(Product.active.is_(True))
        products = (
            await self._session.scalars(
                product_query.order_by(Category.sort_order, Category.name, Product.name)
            )
        ).all()
        prices_by_product = await self._load_price_map(branch_id, [p.id for p in products])

        return CatalogOut(
            updated_at=updated_at,
            categories=[
                CategoryOut(id=category.id, name=category.name, sort_order=category.sort_order)
                for category in categories
            ],
            products=[
                self._product_out(product, prices_by_product.get(product.id, []))
                for product in products
            ],
        )

    async def _load_price_map(
        self, branch_id: str, product_ids: list[str]
    ) -> dict[str, list[PriceOut]]:
        if not product_ids:
            return {}
        rows = (
            await self._session.scalars(
                select(ProductPrice).where(
                    ProductPrice.branch_id == branch_id,
                    ProductPrice.product_id.in_(product_ids),
                )
            )
        ).all()
        result: dict[str, list[PriceOut]] = {}
        for row in rows:
            result.setdefault(row.product_id, []).append(
                PriceOut(tier=row.tier, price=row.price, is_default=row.is_default)  # type: ignore[arg-type]
            )
        return result

    @staticmethod
    def _product_out(product: Product, prices: list[PriceOut]) -> ProductOut:
        """Serializa un producto con los precios de la sucursal consultada."""
        return ProductOut(
            id=product.id,
            sku=product.sku,
            name=product.name,
            category_id=product.category_id,
            unit=product.unit,  # type: ignore[arg-type]
            active=product.active,
            prices=sorted(prices, key=lambda item: _TIER_ORDER.get(item.tier, 99)),
        )

    async def _touch_meta(self, branch_id: str, now: datetime) -> None:
        meta = await self._session.get(CatalogMeta, branch_id)
        if meta is None:
            self._session.add(CatalogMeta(branch_id=branch_id, updated_at=now))
        else:
            meta.updated_at = now

    async def update_product(
        self,
        branch_id: str,
        product_id: str,
        update: AdminProductUpdateIn,
    ) -> ProductOut | None:
        """Actualiza estado global y/o precios de una sucursal."""
        product = await self._session.get(Product, product_id)
        if product is None:
            return None

        now = datetime.now(UTC)
        if update.active is not None:
            product.active = update.active
            branch_ids = list(await self._session.scalars(select(Branch.id)))
            for item_branch in branch_ids:
                await self._touch_meta(item_branch, now)

        if update.prices is not None:
            await self._session.execute(
                delete(ProductPrice).where(
                    ProductPrice.branch_id == branch_id,
                    ProductPrice.product_id == product_id,
                )
            )
            for price in update.prices:
                self._session.add(
                    ProductPrice(
                        branch_id=branch_id,
                        product_id=product_id,
                        tier=price.tier,
                        price=price.price,
                        is_default=price.is_default,
                    )
                )
            await self._touch_meta(branch_id, now)
            result_prices = list(update.prices)
        else:
            price_map = await self._load_price_map(branch_id, [product_id])
            result_prices = price_map.get(product_id, [])

        await self._session.commit()
        return self._product_out(product, result_prices)

    async def seed(self, seed: CatalogOut) -> None:
        """Upsert idempotente de catálogo global y precios de cada sucursal."""
        session = self._session

        for branch in BRANCHES:
            branch_stmt = insert(Branch).values(
                id=branch.id,
                name=branch.name,
                address=branch.address,
                active=True,
            )
            branch_stmt = branch_stmt.on_conflict_do_update(
                index_elements=[Branch.id],
                set_={
                    "name": branch_stmt.excluded.name,
                    "address": branch_stmt.excluded.address,
                },
            )
            await session.execute(branch_stmt)

        for category in seed.categories:
            category_stmt = insert(Category).values(
                id=category.id, name=category.name, sort_order=category.sort_order
            )
            category_stmt = category_stmt.on_conflict_do_update(
                index_elements=[Category.id],
                set_={
                    "name": category_stmt.excluded.name,
                    "sort_order": category_stmt.excluded.sort_order,
                },
            )
            await session.execute(category_stmt)

        await session.execute(update(Product).values(active=False))
        branch_ids = list(await session.scalars(select(Branch.id)))

        for product in seed.products:
            product_stmt = insert(Product).values(
                id=product.id,
                sku=product.sku,
                name=product.name,
                category_id=product.category_id,
                unit=product.unit,
                active=product.active,
            )
            product_stmt = product_stmt.on_conflict_do_update(
                index_elements=[Product.sku],
                set_={
                    "name": product_stmt.excluded.name,
                    "category_id": product_stmt.excluded.category_id,
                    "unit": product_stmt.excluded.unit,
                    "active": product_stmt.excluded.active,
                },
            ).returning(Product.id)
            product_id = (await session.execute(product_stmt)).scalar_one()

            for branch_id in branch_ids:
                await session.execute(
                    update(ProductPrice)
                    .where(
                        ProductPrice.branch_id == branch_id,
                        ProductPrice.product_id == product_id,
                    )
                    .values(is_default=False)
                )
                for price in product.prices:
                    price_stmt = insert(ProductPrice).values(
                        branch_id=branch_id,
                        product_id=product_id,
                        tier=price.tier,
                        price=price.price,
                        is_default=price.is_default,
                    )
                    price_stmt = price_stmt.on_conflict_do_update(
                        index_elements=[
                            ProductPrice.branch_id,
                            ProductPrice.product_id,
                            ProductPrice.tier,
                        ],
                        set_={
                            "price": price_stmt.excluded.price,
                            "is_default": price_stmt.excluded.is_default,
                        },
                    )
                    await session.execute(price_stmt)

                await session.execute(
                    delete(ProductPrice).where(
                        ProductPrice.branch_id == branch_id,
                        ProductPrice.product_id == product_id,
                        ProductPrice.tier.not_in([price.tier for price in product.prices]),
                    )
                )

        for branch_id in branch_ids:
            meta_stmt = insert(CatalogMeta).values(branch_id=branch_id, updated_at=func.now())
            meta_stmt = meta_stmt.on_conflict_do_update(
                index_elements=[CatalogMeta.branch_id],
                set_={"updated_at": func.now()},
            )
            await session.execute(meta_stmt)
        await session.commit()
