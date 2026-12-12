export interface FaqItem {
  q: string;
  a: string;
}

export const faqs: FaqItem[] = [
  {
    q: "Is FreshTrack really free?",
    a: "Yes. FreshTrack is currently free to use, with no Pro tier, upsells, or ads. It is a personal project, and there is no paid tier planned.",
  },
  {
    q: "Do I need to download anything from the App Store?",
    a: 'No. FreshTrack runs in your browser and installs as a home-screen app on iPhone and Android when you tap "Add to Home Screen." You can also use it on your laptop without installing anything.',
  },
  {
    q: "How is this different from a notes app or a spreadsheet?",
    a: "Every item has a freshness date, so the app can show you what is about to expire and email you a reminder. It also ranks recipes by what you already have expiring, which a list or a spreadsheet will not do.",
  },
  {
    q: "Can I scan barcodes to add groceries?",
    a: "Yes. Point your phone camera at a product barcode and FreshTrack looks it up in the Open Food Facts database, fills in the name and category, and suggests a freshness date. It works across browsers. You can also type the barcode number, or skip scanning and add the details yourself.",
  },
  {
    q: "How do I find a recipe for what I already have?",
    a: "Open Recipe Dive. You can search the full recipe catalog and filter by cuisine, category, or cook time. Recipes that use the most of your soon-to-expire ingredients come first.",
  },
  {
    q: "What if I forget to mark items as used or wasted?",
    a: "Nothing breaks. The dashboard still shows what is close to its date. Catching up once a week, say when you take out the trash, is enough to keep the numbers accurate.",
  },
  {
    q: "Can my whole family share one account?",
    a: "Not yet. Each pantry belongs to one Google account, so for now it is easiest if whoever does the groceries keeps the list. Shared pantries are planned.",
  },
  {
    q: "Is my data shared, sold, or used to train anything?",
    a: "No. Your pantry, recipes, and waste history live in your account and are not sold, shared, or used to train any model. Sign-in is Google OAuth so you can revoke access at any time.",
  },
];
