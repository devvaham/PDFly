/**
 * Questions and answers for the newer tool pages. No imports: the pages show them and
 * `scripts/postbuild.mjs` puts the same words in the static HTML that crawlers and AI
 * answer engines read.
 */
export const TOOL_FAQS: Record<string, { q: string; a: string }[]> = {
  "merge-photo-and-signature": [
    { q: "How do I merge my photo and signature into one image?", a: "Add your photo, then add a picture of your signature or draw it. Choose signature below or beside, set the pixel size and KB limit from your form, then tap Make image." },
    { q: "Can I get a file between two sizes, like 20KB and 50KB?", a: "Yes. Set 50 as the maximum and 20 as the minimum. If the file comes out too light, it is padded up to the minimum and the picture looks the same." },
    { q: "My signature photo has a grey shadow. Will it show?", a: "Keep 'Clean the paper behind the signature' ticked. It turns the paper white and keeps the ink. A dark pen on plain white paper works best." },
    { q: "Does every form want one combined image?", a: "No. Many forms ask for the photo and the signature as two separate files. Check your notification first. For two files, use Resize Image to KB instead." },
    { q: "Are my photo and signature uploaded?", a: "No. Your browser makes the image on your own device." },
  ],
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
    { q: "How do I make a love game for my partner?", a: "Write both names, then type your secret messages. Each one becomes a flower. Add a letter for the end and send the link on WhatsApp." },
    { q: "What does the other person do?", a: "They open the link and play three short levels: find flowers, catch falling hearts and match pairs. Your messages open as they play, and the letter comes last." },
    { q: "Can I still give love coupons?", a: "Yes. Pick the Love coupons set, or write each coupon as a message, like 'one free hug'." },
    { q: "How long does the link work?", a: "You choose 1 day, 7 days or 30 days. After that the game shows as closed and our copy is deleted. Anyone who played or copied it before then may still remember it, so keep real secrets out." },
    { q: "Are the names or messages stored anywhere?", a: "To keep the link short we store your game, but your browser locks it first with a key made from the code in the link. The code sits after the # sign and is never sent to us. The game is deleted when the time you picked runs out. Anyone you share the link with can read the messages." },
    { q: "Can I send the game as a file instead?", a: "Yes. Tap Download as a game file and send that file. It opens in Chrome on an Android phone or a computer and works offline. iPhones do not run game files, so send the link to an iPhone. A file has no expiry." },
  ],
  "id-card-front-back-print": [
    { q: "How do I print the front and back of an Aadhaar or PAN card on one page?", a: "Crop a photo of each side to the card's edges, add both here and download the PDF. Print it at 100% or 'Actual size', not 'Fit to page'." },
    { q: "Will the card print at real size?", a: "Each side is placed in an 85.6 x 54 mm box, the size of Aadhaar, PAN, voter and licence cards, as long as your printer does not scale the page." },
    { q: "Is my ID uploaded?", a: "No. The PDF is made by your browser on your own device." },
    { q: "Should I mark the copy?", a: "If you are handing it to someone, add the purpose with the Watermark PDF tool after downloading." },
  ],
};
