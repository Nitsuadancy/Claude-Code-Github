import { FOUNDING_FEE_FREE_MONTHS, KITCHEN_FEE_TERMS, MOVEMENT_FEE_TERMS } from '@/lib/pricing';
import { FOUNDING_PRO_FREE_MONTHS, PRO_PRICE_LABEL } from '@/lib/pro';

/**
 * Manna's privacy policy and terms of service, shown in the app.
 *
 * DRAFTS for attorney review: not in effect. Before launch, a lawyer should
 * review both before they take effect.
 */

/**
 * Where customers and cooks write to Manna: the Help & support page, the
 * terms and the privacy policy. An alias of the team inbox; someone must read
 * it every day.
 */
export const LEGAL_CONTACT = 'support@eatmanna.app';

/** The company behind Manna, as registered with the State of Florida. */
export const LEGAL_COMPANY = 'Manna Marketplace LLC, a Florida limited liability company';

export interface LegalSection {
  heading: string;
  /** Paragraphs; a line starting with "- " is a bullet. */
  body: string[];
}

export interface LegalDocument {
  title: string;
  status: string;
  sections: LegalSection[];
}

export const PRIVACY_POLICY: LegalDocument = {
  title: 'Privacy Policy',
  status: 'Draft for review. Not yet in effect.',
  sections: [
    {
      heading: 'Who we are',
      body: [
        `Manna is a marketplace, starting in Orlando, Florida, where neighbors order food from home kitchens for pickup. Manna is run by ${LEGAL_COMPANY} (“Manna”, “we”). This policy explains what information Manna collects, why, and the choices you have.`,
      ],
    },
    {
      heading: 'What we collect',
      body: [
        '- Account details: your mobile number, name and email.',
        '- Preferences: your neighborhood, and the diets and allergens you choose to tell us about.',
        '- Orders: what you order, from which kitchen, pickup times, notes to the chef, tips, discount codes you use, your reviews and any reviews you report.',
        '- Custom order requests: what you ask a kitchen for, the date, how many people and your budget, and the kitchen’s price.',
        '- Kitchens you save, so kitchens on Manna Pro can send you alerts.',
        '- Help requests: what you tell our support team when you ask for help with an order. The kitchen does not see them.',
        '- Order messages: what you and the kitchen write to each other in an order’s chat, and when you read them. Your phone number is never shared.',
        '- For kitchens: your kitchen details, menu, photos and intro video, pickup address and pickup spot photo, opening hours, photo updates you send on orders, and the documents you upload for verification, such as a food handler certificate and ID. On Manna Pro, also your plan, drops, discount codes, alerts and label details.',
        '- Payments: handled by our payment provider. Manna does not store full card numbers.',
        '- Device information: app version, device type and crash reports, so we can fix problems.',
        '- If you add a pickup to your calendar, the event is saved in your phone’s calendar, not sent to Manna. On iPhone, Manna asks only to add events and cannot read your calendar.',
      ],
    },
    {
      heading: 'How we use it',
      body: [
        '- To run Manna: show kitchens, take orders, and keep customers and kitchens updated about each order.',
        '- To verify kitchens: we review documents before a kitchen is marked Verified.',
        '- To keep Manna safe: prevent fraud, enforce our terms, and respond to reports. Our team reads order messages only when someone reports them.',
        '- To support you and improve the app.',
        '- To send messages you need, like sign-in codes and order updates.',
      ],
    },
    {
      heading: 'Who sees what',
      body: [
        '- The kitchen you order from sees your name, your order, your notes and your pickup time. A kitchen you send a custom order request to sees what you wrote in it.',
        '- Kitchens on Manna Pro see summaries of their own orders, such as how often a customer has ordered. They don’t see other kitchens’ orders.',
        '- Customers see a kitchen’s name, story, menu, neighborhood and reviews. A kitchen’s street address is shared only with a customer whose order the kitchen has accepted.',
        '- Reviews show your first name and last initial.',
        '- Service providers that run Manna for us, such as hosting, payments, text messages and notifications, process information only to provide their service.',
        '- We may share information if the law requires it, to protect people’s safety, or as part of a sale or merger of the business.',
        'Manna does not sell your personal information.',
      ],
    },
    {
      heading: 'Keeping and deleting your information',
      body: [
        'You can delete your account at any time from your profile. We then remove your details, favorites and, for kitchens, your listing, address and documents. Order and review records are kept without your name or contact details, because kitchens need them for their records.',
        'We keep other information only as long as we need it to run Manna or to meet legal obligations.',
      ],
    },
    {
      heading: 'Your choices',
      body: [
        '- Edit your name, email, neighborhood, diet and allergies in your profile.',
        '- Turn notifications on or off in your phone’s settings.',
        '- Ask us for a copy of your information or to correct it.',
      ],
    },
    {
      heading: 'Children',
      body: ['Manna is not meant for children under 13, and we do not knowingly collect information from them.'],
    },
    {
      heading: 'Security',
      body: [
        'We protect your information with access controls and encryption in transit, and limit who on our team can see it. No system is perfectly secure, so please keep your phone and account safe.',
      ],
    },
    {
      heading: 'Changes and contact',
      body: [
        'If we change this policy, we will update it here and tell you in the app before important changes take effect.',
        `Questions or requests: ${LEGAL_CONTACT}.`,
      ],
    },
  ],
};

export const TERMS_OF_SERVICE: LegalDocument = {
  title: 'Terms of Service',
  status: 'Draft for review. Not yet in effect.',
  sections: [
    {
      heading: 'What Manna is',
      body: [
        `These terms are an agreement between you and ${LEGAL_COMPANY} (“Manna”, “we”).`,
        'Manna connects customers with independent home cooks and kitchens. Each kitchen is its own business and the seller of its food: it makes, packages, labels and sells it. Manna is not the seller. Manna provides the app, takes payment on the kitchen’s behalf, and helps coordinate pickup.',
      ],
    },
    {
      heading: 'Your account',
      body: [
        'You need a mobile number to sign in. Keep your account secure and your details accurate. You must be at least 18 to sell on Manna, and at least 13 to use it otherwise.',
      ],
    },
    {
      heading: 'Ordering',
      body: [
        '- Kitchens set their own prices, menus, hours and daily limits.',
        `- Manna adds a movement fee at checkout: ${MOVEMENT_FEE_TERMS}. Menu prices are the kitchen’s own, with no markup, and tips go entirely to the kitchen.`,
        '- Orders are for pickup at the time you choose. The kitchen shares its pickup address once it accepts your order.',
        '- If a kitchen declines your order or cancels a bake day, you are not charged, or you get a full refund.',
        '- You can cancel an order until the kitchen accepts it.',
        '- Kitchens marked “Featured” are on Manna Pro, a paid plan for kitchens, and take turns in featured spots.',
        '- Discount codes are offered by kitchens. They can have limits and end dates, only work at that kitchen, and have no cash value.',
        '- For a custom order, the kitchen sends a price and a pickup time first. Nothing is charged until you accept.',
        '- When you save a kitchen on Manna Pro, it can send you up to 2 alerts a week. Unsave it to stop.',
        '- Pick up in your pickup window, or within 2 hours of your order being ready. Food that is not picked up within 30 minutes after that is still paid to the kitchen, because it was made for you.',
        `- If something is wrong with your order, tell us within 24 hours at ${LEGAL_CONTACT} and we will work it out with the kitchen.`,
      ],
    },
    {
      heading: 'Food safety and allergies',
      body: [
        'Manna does not inspect kitchens or test food. Kitchens marked “Home kitchen” have no food permit or license on file with Manna and may not be licensed or inspected by any authority. Kitchens marked “Licensed kitchen” have a permit or license that our team reviewed. A Verified badge means our team checked the cook’s ID and food handler certificate.',
        'You decide which kitchens to order from. Each kitchen lists its ingredients and allergens: always check them, and tell the cook about allergies in your order note.',
      ],
    },
    {
      heading: 'For kitchens',
      body: [
        '- You are solely responsible for following the food laws of your state, county and city for everything you sell, including what you may sell from home, permits and licenses, labels, sales limits, taxes and home-business rules. You confirm this before opening your kitchen. Manna does not check that you comply.',
        '- Only upload permits and licenses that are real, current and yours. Tell us if one expires or is revoked.',
        '- We strongly recommend product liability insurance.',
        '- You agree to cover Manna’s costs, including reasonable legal fees, for claims arising from your food, your kitchen or your breach of these terms.',
        '- List accurate ingredients, allergens, prices and photos of your own food. Manna’s printable labels are a starting point: you’re responsible for making sure your labels meet your state’s and county’s rules.',
        '- Post only photos and videos you took or have the right to share, and don’t show other people without their permission. Your pickup spot photo is shared only with customers whose orders you accept.',
        '- Honor the orders you accept, and keep customers’ information private.',
        `- Opening a kitchen is free. Manna keeps a kitchen fee of ${KITCHEN_FEE_TERMS} (what the customer pays for the food on each completed order) from your payout. Tips are never charged. Founding kitchens pay no kitchen fee for their first ${FOUNDING_FEE_FREE_MONTHS} months after opening.`,
        '- Manna will tell you at least 30 days before any change to the kitchen fee. Manna Pro is optional and billed separately.',
        '- Invites: when a cook who entered your invite code opens their kitchen and Manna approves it, you each get a month with no kitchen fee. Months stack up to a year ahead, have no cash value, and count once per new kitchen. Codes between your own kitchens or made-up accounts don’t count, and Manna may remove rewards earned that way or end the program with notice.',
      ],
    },
    {
      heading: 'Manna Pro',
      body: [
        `- Manna Pro is an optional plan for kitchens: ${PRO_PRICE_LABEL.monthly} or ${PRO_PRICE_LABEL.yearly}, plus any tax. Founding kitchens get it free for their first ${FOUNDING_PRO_FREE_MONTHS} months on Manna.`,
        '- Pro renews automatically until you cancel. You can cancel any time, and Pro stays on until the end of the period you paid for. Partial periods aren’t refunded unless the law requires it. We’ll tell you at least 30 days before any change to Pro’s price.',
        '- Featured spots are shared between Pro kitchens and marked “Featured”. They don’t guarantee orders.',
        '- Discount codes you create are paid for by you: they come off your food price, and fees are worked out on what the customer pays.',
        '- The price you send for a custom order is your offer. Once the customer accepts it, it’s an order like any other.',
        '- Alerts go only to people who saved your kitchen, up to 2 a week, and must be about your kitchen and its food.',
      ],
    },
    {
      heading: 'Reviews and content',
      body: [
        'Reviews must be honest and about a real order. You keep ownership of what you post, and you allow Manna to show it in the app and to promote Manna.',
        'Manna has no tolerance for abusive or objectionable content. Anyone can report a review or a message from the app. We check every report within 24 hours, remove content that breaks these terms, and may close the account that posted it.',
      ],
    },
    {
      heading: 'Order messages',
      body: [
        'Once a kitchen accepts your order, you and the kitchen can message each other about it until 24 hours after pickup. Keep messages about the order: changes, timing and pickup.',
        'Pay for orders in Manna. Payments made outside the app, such as by Venmo, Cash App or Zelle, aren’t covered by Manna if something goes wrong.',
        'Either of you can block the other at any time, which stops the chat both ways, and report any message to our team.',
      ],
    },
    {
      heading: 'Things you can’t do',
      body: [
        '- Break the law, or sell food you aren’t allowed to sell where you live.',
        '- Mislead customers or kitchens, or post fake reviews.',
        '- Harass anyone, or misuse anyone’s personal information.',
        '- Interfere with how Manna works.',
      ],
    },
    {
      heading: 'Ending your use',
      body: [
        'You can delete your account at any time. We may suspend or close accounts that break these terms or put others at risk.',
      ],
    },
    {
      heading: 'Our responsibility',
      body: [
        'Manna is provided as is. Kitchens, not Manna, are responsible for the food they make and sell, including its safety and its compliance with the law. To the extent the law allows, Manna is not liable for indirect losses, and our total liability for any claim is limited to the fees you paid Manna in the 12 months before it.',
      ],
    },
    {
      heading: 'Changes, law and contact',
      body: [
        'We may update these terms and will tell you in the app before important changes take effect. These terms are governed by the laws of Florida.',
        `Questions: ${LEGAL_CONTACT}.`,
        'ZIP code data © GeoNames (geonames.org), used under the Creative Commons Attribution 4.0 license.',
      ],
    },
  ],
};
