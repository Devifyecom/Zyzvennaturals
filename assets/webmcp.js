/*
  WebMCP tools for AI agents (https://github.com/webmachinelearning/webmcp).
  Loaded only when the browser exposes navigator.modelContext (see theme.liquid),
  so regular visitors never download it. Every tool calls an existing, public
  Shopify storefront endpoint; nothing here changes how the store behaves.
  Forms are also annotated declaratively (toolname / tooldescription attributes).
*/
(function () {
  var mc = navigator.modelContext;
  if (!mc) return;

  var root = (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || '/';

  function text(value) {
    return { content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value) }] };
  }

  function money(cents) {
    return (Number(cents) / 100).toFixed(2);
  }

  var tools = [
    {
      name: 'find_products',
      description:
        'Find Zyzven Naturals products (herbal teas, supplements, skincare) by keyword and return their titles, prices, availability and URLs.',
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Keywords, e.g. a product name, ingredient or health goal' },
          limit: { type: 'number', description: 'Maximum number of products to return (1-10)', minimum: 1, maximum: 10 },
        },
        required: ['query'],
      },
      execute: function (input) {
        var limit = Math.min(Math.max(parseInt(input && input.limit, 10) || 5, 1), 10);
        var url =
          root +
          'search/suggest.json?q=' +
          encodeURIComponent((input && input.query) || '') +
          '&resources[type]=product&resources[limit]=' +
          limit;
        return fetch(url, { headers: { Accept: 'application/json' } })
          .then(function (r) { return r.json(); })
          .then(function (data) {
            var products = ((data.resources || {}).results || {}).products || [];
            return text(
              products.map(function (p) {
                return { title: p.title, price: p.price, available: p.available, url: new URL(p.url, location.origin).href };
              })
            );
          });
      },
    },
    {
      name: 'get_cart',
      description: 'Return the current shopping cart: items, quantities, variant IDs and total.',
      inputSchema: { type: 'object', properties: {} },
      execute: function () {
        return fetch(root + 'cart.js', { headers: { Accept: 'application/json' } })
          .then(function (r) { return r.json(); })
          .then(function (cart) {
            return text({
              item_count: cart.item_count,
              currency: cart.currency,
              total: money(cart.total_price),
              items: (cart.items || []).map(function (i) {
                return { title: i.title, variant_id: i.variant_id, quantity: i.quantity, line_price: money(i.final_line_price) };
              }),
            });
          });
      },
    },
    {
      name: 'add_variant_to_cart',
      description:
        'Add a product variant to the shopping cart by its numeric variant ID (shown on product pages and returned by get_cart). Does not check out.',
      inputSchema: {
        type: 'object',
        properties: {
          variant_id: { type: 'number', description: 'Numeric Shopify variant ID' },
          quantity: { type: 'number', description: 'How many to add (default 1)', minimum: 1 },
        },
        required: ['variant_id'],
      },
      execute: function (input) {
        var qty = Math.max(parseInt(input && input.quantity, 10) || 1, 1);
        return fetch(root + 'cart/add.js', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ items: [{ id: Number(input && input.variant_id), quantity: qty }] }),
        })
          .then(function (r) { return r.json().then(function (body) { return { ok: r.ok, body: body }; }); })
          .then(function (res) {
            if (!res.ok) return text('Could not add to cart: ' + (res.body.description || res.body.message || 'unknown error'));
            // Let the theme refresh the cart icon/drawer the same way its own forms do.
            if (typeof publish === 'function' && window.PUB_SUB_EVENTS) {
              publish(PUB_SUB_EVENTS.cartUpdate, { source: 'webmcp' });
            }
            var item = (res.body.items || [])[0] || {};
            return text('Added ' + qty + ' x ' + (item.title || 'item') + ' to the cart.');
          });
      },
    },
  ];

  try {
    if (typeof mc.registerTool === 'function') {
      tools.forEach(function (tool) { mc.registerTool(tool); });
    } else if (typeof mc.provideContext === 'function') {
      mc.provideContext({ tools: tools });
    }
  } catch (e) {
    /* An agent-facing API mismatch must never affect shoppers. */
  }
})();
