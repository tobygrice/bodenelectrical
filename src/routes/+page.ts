// Built once, ahead of time, rather than on every visit. That also means a
// mistake in src/content stops the build with a message, rather than taking
// the live site down.
export const prerender = true;
