/** Shared Tailwind classes so every screen looks the same. Colours come from globals.css. */

const button =
  "inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium disabled:opacity-50";

/** Purple: submitting forms and starting things (sign up, send, new document). */
export const submitButton = `${button} bg-secondary text-white shadow-sm hover:opacity-90`;

/** Blue: other primary actions, such as downloading a PDF. */
export const actionButton = `${button} bg-primary text-white shadow-sm hover:opacity-90`;

/** Outlined: secondary choices (sign in, sign out). */
export const outlineButton = `${button} border border-zinc-300 bg-white text-navy hover:bg-zinc-50`;

export const input =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none";

export const card = "rounded-lg border border-zinc-200 bg-white shadow-sm";
