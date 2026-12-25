/** A static site has no pages for ids made up later, so the demo puts them in the query. */
const demo = process.env.NEXT_PUBLIC_DEMO === "1";

export const itemPath = (id: string) => (demo ? `/vault/item?id=${id}` : `/vault/${id}`);
export const setlistPath = (id: string) => (demo ? `/setlists/set?id=${id}` : `/setlists/${id}`);
