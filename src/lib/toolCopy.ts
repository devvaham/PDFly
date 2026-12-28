/**
 * Questions and answers for the newer tool pages. No imports: the pages show them and
 * `scripts/postbuild.mjs` puts the same words in the static HTML that crawlers and AI
 * answer engines read.
 */
export const TOOL_FAQS: Record<string, { q: string; a: string }[]> = {
  "organize-pdf": [
    { q: "How do I organize the pages of a PDF?", a: "Add the PDF, then drag a page onto another to move it, or use the arrow buttons on a phone. Turn or remove any page, then tap Download organized PDF." },
    { q: "Is my original file changed?", a: "No. You download a new PDF and the file on your device stays as it was. Bookmarks and form fields may not carry over to the new file." },
    { q: "Are my files uploaded?", a: "No. The page previews and the new PDF are made by your browser on your device." },
  ],
  "add-page-numbers-to-pdf": [
    { q: "How do I add page numbers to a PDF?", a: "Add the PDF, pick a style and a position, set the starting number and tap Add page numbers. A new numbered PDF downloads." },
    { q: "Can I leave the cover page without a number?", a: "Yes. Tick 'Skip the first page' and numbering starts on the second page." },
    { q: "Can numbering start from a number other than 1?", a: "Yes. Set 'Start at', for example when this file continues another one." },
    { q: "Are my files uploaded?", a: "No. The numbers are added by your browser on your own device." },
  ],
  "watermark-pdf": [
    { q: "How do I put a watermark on a PDF?", a: "Add the PDF, type the words, choose direction, colour and strength, then tap Add watermark. The mark goes on every page of a new PDF." },
    { q: "What should I write when sharing an ID copy?", a: "Say who it is for and why, for example 'Only for SIM verification'. It makes reuse of your copy harder." },
    { q: "Can the watermark be removed?", a: "Yes, someone with a PDF editor may be able to. Treat it as a deterrent, not a lock." },
    { q: "Are my files uploaded?", a: "No. The watermark is added by your browser on your own device." },
  ],
  "love-coupon-maker": [
    { q: "How do I make a love coupon book?", a: "Write one promise on each line of the list, add both names and pick a garden. Download the PDF and each line becomes one coupon, four to a page." },
    { q: "Can my partner open it on their phone?", a: "Yes. Tap Send as a gift. They get a link to the same garden, open the flowers one by one and can send you a coupon on WhatsApp when they want to use it." },
    { q: "When is Valentine week in 2027?", a: "It runs from Rose Day on 7 February to Valentine's Day on Sunday, 14 February 2027." },
    { q: "How do I give the coupons on paper?", a: "Print the PDF, cut along the dashed lines and staple them into a small book." },
    { q: "Are names or coupons sent anywhere?", a: "Your browser makes the PDF on your own device and keeps your last garden so you can come back to it. A gift link holds the names and coupons after the # sign, which browsers do not send to our server. Anyone you share the link with can read them." },
  ],
  "id-card-front-back-print": [
    { q: "How do I print the front and back of an Aadhaar or PAN card on one page?", a: "Crop a photo of each side to the card's edges, add both here and download the PDF. Print it at 100% or 'Actual size', not 'Fit to page'." },
    { q: "Will the card print at real size?", a: "Each side is placed in an 85.6 x 54 mm box, the size of Aadhaar, PAN, voter and licence cards, as long as your printer does not scale the page." },
    { q: "Is my ID uploaded?", a: "No. The PDF is made by your browser on your own device." },
    { q: "Should I mark the copy?", a: "If you are handing it to someone, add the purpose with the Watermark PDF tool after downloading." },
  ],
};
