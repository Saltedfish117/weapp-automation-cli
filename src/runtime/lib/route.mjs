/**
 * Route target helpers shared by the navigation commands.
 *
 * The automator reports page.path without the query string, so a reLaunch or
 * navigateTo that only changes the query previously matched the page that was
 * still current and returned success before the route actually happened.
 * These helpers keep that decision in one testable place.
 */

/**
 * Split a route target into the path and query the mini program reports.
 *
 * @param {string|undefined|null} target e.g. "pages/list/index?club_id=61"
 * @returns {{path: string, query: Record<string, string>, hasQuery: boolean}}
 *   path without a leading slash, decoded query pairs, and whether any
 *   query string was present at all
 */
export function splitRouteTarget(target) {
  const text = target === undefined || target === null ? '' : String(target);
  const separator = text.indexOf('?');
  const rawPath = separator === -1 ? text : text.slice(0, separator);
  const rawQuery = separator === -1 ? '' : text.slice(separator + 1);
  const query = {};
  if (rawQuery) {
    for (const [key, value] of new URLSearchParams(rawQuery)) query[key] = value;
  }
  return { path: rawPath.replace(/^\//, ''), query, hasQuery: rawQuery !== '' };
}

/**
 * True when the page has reached the requested route.
 *
 * Query comparison is one-way: extra query fields already on the page are
 * ignored, but every requested field must match by string value. A target
 * without a query only has to match the path.
 *
 * @param {{path: string, query?: object}|null|undefined} page current page
 * @param {string|undefined|null} target requested route
 * @returns {boolean}
 */
export function matchesRouteTarget(page, target) {
  if (!page || typeof page.path !== 'string') return false;
  const { path: expectedPath, query: expectedQuery, hasQuery } = splitRouteTarget(target);
  if (page.path !== expectedPath) return false;
  if (!hasQuery) return true;
  const actual = page.query ?? {};
  return Object.keys(expectedQuery).every((key) => String(actual[key]) === String(expectedQuery[key]));
}

/**
 * Turn a `--wait-ready` value into a ready spec.
 *
 * A leading slash, a `pages/` prefix, or any bare multi-segment path is a
 * route; everything else (#id, .class, view[data-x], tag names) is a selector
 * that must match at least once. A route written with a query waits for the
 * path only, because the ready route condition compares page.path; the query
 * stays a separate assertion instead of being silently ignored.
 *
 * @param {string} target value of --wait-ready
 * @returns {{conditions: object[]}} ready spec accepted by readyFor()
 */
export function readySpecForTarget(target) {
  const text = String(target).trim();
  const looksLikeRoute =
    text.startsWith('/') ||
    text.startsWith('pages/') ||
    (!/[#\[\]:>*~+\s]/.test(text) && text.includes('/'));
  if (!looksLikeRoute) return { conditions: [{ type: 'selector', selector: text }] };
  return { conditions: [{ type: 'route', equals: splitRouteTarget(text).path }] };
}