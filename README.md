# Where the AI got it wrong, and how I fixed it

1. The AI proposed a flat product model: one document per product, with a single SKU, price and stock. For different sizes it suggested separate products, such as "Shampoo 5ml" and "Shampoo 10ml".

   I rejected that, because a real store enters the product name once (for example "Sunsilk") and then adds sizes under it, each with its own price and stock. I redesigned the model so a **product holds a list of variants**, and each variant has its own SKU, unit size, price, stock and low-stock level. The brief's per-product fields (SKU, price, stock, low-stock level) now live on each variant. Orders and stock updates work on variants.

2. The AI also made the model stricter than needed: it required every product to have at least one variant, so a product could not be saved without a price and size.

   I removed that rule, because in practice someone may add a product today and enter its sizes and prices later. A product can now exist with no variants. Only variants can be ordered, so a product without any is simply not available to order yet.
