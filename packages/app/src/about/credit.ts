// An entry of the About dialog's "Licenses and thanks" (credits.ts).

export interface Credit {
  name: string
  // One line: what it does in this app.
  use: string
  license: string
  home: string
  // The shipped license text (`licenses/…`, next to the app) or, for a license not shipped, its URL.
  text?: string
  // How we changed it, where a license asks to say so (CC BY).
  changes?: string
  // The npm package this entry covers, if it is one.
  package?: string
  // Files in public/ this entry covers (exact paths, or a folder ending in /).
  files?: string[]
}

export interface CreditGroup {
  title: string
  credits: Credit[]
}
