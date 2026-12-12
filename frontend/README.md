# Prelegal frontend: Mutual NDA Creator

A Next.js prototype (Jira PREL-3). Fill in the key terms of a Mutual NDA, see the agreement update as you type, and download it as a PDF.

## Run it

```bash
cd frontend
npm install
npm run dev      # http://localhost:3000
```

`npm run build` creates a production build. `npm run lint` checks the code.

## How it works

- **Templates come from the repo.** `lib/templates.ts` reads `../templates/Mutual-NDA-coverpage.md` and `../templates/Mutual-NDA.md` while the page is prerendered at build time, so the CommonPaper dataset stays the single source of truth.
- **One document model, two renderers.** `lib/nda/document.ts` parses the templates and combines them with the form values into a list of blocks (headings, cover-page fields, numbered clauses, the signature table). `components/NdaPreview.tsx` renders those blocks as HTML; `components/NdaPdf.tsx` renders the same blocks with `@react-pdf/renderer`. The preview and the PDF therefore always match.
- **The PDF is made in the browser.** The PDF library is loaded only when "Download PDF" is clicked. Nothing is sent to a server.
- **The Standard Terms are unchanged.** The cover page states that they are identical to CommonPaper's published version, so the user's values go on the Cover Page. In the Standard Terms, terms such as **Governing Law** appear in bold and refer back to the Cover Page.

## Known limitations

- **The PDF covers Western European text only.** It uses the PDF format's built-in Times font, which covers Latin-1 characters only. Names or addresses in other scripts (e.g. Chinese or Cyrillic) display correctly in the preview but not in the PDF. Fix: bundle a Unicode font with `Font.register`.
- **The parser handles the Mutual NDA only.** It doesn't yet understand the other templates' markup (`orderform_link` and `header_3` spans, nested `1.1` / `(a)` numbering). Generalise it when the next template is added.

The templates are © Common Paper, used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See `../templates/LICENSE.txt`.
