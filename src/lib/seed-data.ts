import type { ActivityType } from "@/generated/prisma/enums";
import type { Format, Status, Style } from "./humor";

type SeedItem = {
  key: string;
  format: Format;
  status: Status;
  title?: string;
  setup: string;
  punchline: string;
  callbacks?: string;
  author?: string;
  source?: string;
  year?: number;
  laughScore?: number;
  laughs: number;
  durationSec?: number;
  styles: Style[];
  tags: string[];
  notes?: string;
};

const HOUSE = "PunchlineVault";

/**
 * Jokes credited to PunchlineVault were written for this project.
 * Quoted excerpts are from public-domain works. Specials carry our own short descriptions.
 */
export const SEED_ITEMS: SeedItem[] = [
  {
    key: "fridge",
    format: "ONE_LINER",
    status: "STAGE_READY",
    setup: "My smart fridge sends me notifications now.",
    punchline: "Last night it just said, “We need to talk.”",
    author: HOUSE,
    laughScore: 8,
    laughs: 31,
    styles: ["Tech", "Dry"],
    tags: ["home", "clean"],
  },
  {
    key: "password",
    format: "ONE_LINER",
    status: "STAGE_READY",
    setup: "The site said my new password can’t be the same as my old password.",
    punchline: "That’s how I found out what my old password was.",
    author: HOUSE,
    laughScore: 9,
    laughs: 42,
    styles: ["Tech", "Observational"],
    tags: ["office", "clean"],
  },
  {
    key: "standing-desk",
    format: "ONE_LINER",
    status: "TESTING",
    setup: "I bought a standing desk for my health.",
    punchline: "Turns out you can be tired in both positions.",
    author: HOUSE,
    laughScore: 7,
    laughs: 14,
    styles: ["Dry", "Observational"],
    tags: ["office", "clean"],
  },
  {
    key: "baker",
    format: "ONE_LINER",
    status: "STAGE_READY",
    setup: "My sourdough starter died while I was on holiday.",
    punchline: "It was a tough loaf, but it’s in a batter place.",
    author: HOUSE,
    laughScore: 6,
    laughs: 19,
    styles: ["Pun"],
    tags: ["food", "clean", "icebreaker"],
  },
  {
    key: "calendar",
    format: "ONE_LINER",
    status: "STAGE_READY",
    setup: "I got fired from the calendar factory.",
    punchline: "All I did was take a day off.",
    author: "Traditional",
    laughScore: 6,
    laughs: 23,
    styles: ["Pun"],
    tags: ["classic", "clean", "icebreaker"],
  },
  {
    key: "will",
    format: "ONE_LINER",
    status: "TESTING",
    setup: "My grandfather left me his watch in the will.",
    punchline: "The lawyer said he’d wanted me to know exactly how late I was.",
    author: HOUSE,
    laughScore: 8,
    laughs: 17,
    styles: ["Dark", "Dry"],
    tags: ["family"],
  },
  {
    key: "self-checkout",
    format: "STANDUP_BIT",
    status: "STAGE_READY",
    title: "Self-checkout",
    setup:
      "I used the self-checkout yesterday, and it accused me of theft. In front of people. “Unexpected item in the bagging area.” Ma’am, it’s an onion. You asked me to put it there. I did everything you said, and now a teenager with a lanyard is walking over to decide whether I’m a good person.",
    punchline:
      "So he looks at the onion, he looks at me, he taps his little card, and I heard myself say, “Thank you, officer.”",
    callbacks:
      "I worked an entire shift at that store, and I paid them.\nMy wife asked how the shopping went. I said I’m not allowed to discuss an ongoing case.",
    author: HOUSE,
    laughScore: 9,
    laughs: 38,
    styles: ["Observational"],
    tags: ["shopping", "clean", "opener"],
    notes: "Hold the pause after “taps his little card”. The laugh is in the wait.",
  },
  {
    key: "group-chat",
    format: "STANDUP_BIT",
    status: "STAGE_READY",
    title: "Family group chat",
    setup:
      "My mum discovered the thumbs-up reaction, and it has ended conversations across three continents. I sent the family a paragraph. I said I’d been struggling, I said I was thinking of moving home, I said I might need some support.",
    punchline: "Thumbs up. And then, eleven minutes later, a photo of a soup.",
    callbacks:
      "It was a good soup. I moved home.\nMy dad’s reply arrived by email. Subject line: “Re: You.”",
    author: HOUSE,
    laughScore: 8,
    laughs: 27,
    styles: ["Observational", "Tech"],
    tags: ["family", "clean"],
  },
  {
    key: "standup-meeting",
    format: "STANDUP_BIT",
    status: "TESTING",
    title: "The other kind of stand-up",
    setup:
      "At my office we have a meeting every morning called a stand-up. Fifteen people in a circle, everyone says what they did yesterday, nobody laughs, and one man goes way over his time.",
    punchline: "So when I started doing open mics, I already had three years of experience.",
    callbacks: "Same notes, too. “Let’s take this offline.”",
    author: HOUSE,
    laughScore: 8,
    laughs: 21,
    styles: ["Tech", "Dry"],
    tags: ["office", "clean", "opener"],
  },
  {
    key: "meditation",
    format: "STANDUP_BIT",
    status: "IDEA",
    title: "Meditation streak",
    setup:
      "My meditation app tells me when I’ve broken my streak. I was calm for forty days. Forty days of inner peace, and then I missed one, and a cartoon cloud looked disappointed in me.",
    punchline: "I have never been so angry at weather.",
    callbacks: "I now meditate out of spite. Day sixty-one.",
    author: HOUSE,
    laughs: 5,
    styles: ["Tech", "Observational"],
    tags: ["wellness", "clean"],
    notes: "Needs a stronger second beat. Maybe the cloud sends an email?",
  },
  {
    key: "modest-proposal",
    format: "SATIRE_SKETCH",
    status: "STAGE_READY",
    title: "A Modest Proposal (excerpt)",
    setup:
      "I have been assured by a very knowing American of my acquaintance in London, that a young healthy child well nursed, is, at a year old,",
    punchline:
      "a most delicious nourishing and wholesome food, whether stewed, roasted, baked, or boiled.",
    author: "Jonathan Swift",
    source: "A Modest Proposal, public domain",
    year: 1729,
    laughScore: 9,
    laughs: 16,
    styles: ["Satire", "Dark"],
    tags: ["classic", "literature"],
    notes: "The sentence stays reasonable until the last possible word. Study where the turn sits.",
  },
  {
    key: "bore",
    format: "SATIRE_SKETCH",
    status: "STAGE_READY",
    title: "Bore, n.",
    setup: "A person who talks",
    punchline: "when you wish him to listen.",
    author: "Ambrose Bierce",
    source: "The Devil’s Dictionary, public domain",
    year: 1911,
    laughScore: 8,
    laughs: 12,
    styles: ["Satire", "Dry"],
    tags: ["classic", "literature", "clean"],
  },
  {
    key: "earnest",
    format: "SATIRE_SKETCH",
    status: "STAGE_READY",
    title: "Lady Bracknell on parents",
    setup: "To lose one parent, Mr. Worthing, may be regarded as a misfortune;",
    punchline: "to lose both looks like carelessness.",
    author: "Oscar Wilde",
    source: "The Importance of Being Earnest, public domain",
    year: 1895,
    laughScore: 10,
    laughs: 29,
    styles: ["Satire", "Dry", "Dark"],
    tags: ["classic", "literature"],
  },
  {
    key: "wellness-memo",
    format: "SATIRE_SKETCH",
    status: "TESTING",
    title: "All-staff memo: burnout",
    setup:
      "Dear team, we heard you. The survey was clear: you are exhausted, and there are too many meetings. Your wellbeing is our highest priority.",
    punchline: "Please join us for a mandatory two-hour meeting about it, Friday at 5 p.m.",
    callbacks: "Lunch will not be provided, as part of our commitment to listening.",
    author: HOUSE,
    laughScore: 7,
    laughs: 18,
    styles: ["Satire", "Tech"],
    tags: ["office", "clean"],
  },
  {
    key: "deploy-friday",
    format: "MEME_CAPTION",
    status: "STAGE_READY",
    setup: "A man calmly watering his garden while the house behind him is on fire.",
    punchline: "Works on my machine.",
    author: HOUSE,
    laughScore: 8,
    laughs: 34,
    styles: ["Tech"],
    tags: ["developers", "clean"],
  },
  {
    key: "cat-keyboard",
    format: "MEME_CAPTION",
    status: "IDEA",
    setup: "A cat asleep across an open laptop, one paw on the Enter key.",
    punchline: "Senior reviewer. Approved without comments.",
    author: HOUSE,
    laughs: 9,
    styles: ["Tech", "Observational"],
    tags: ["developers", "animals", "clean"],
  },
  {
    key: "gym-january",
    format: "MEME_CAPTION",
    status: "ARCHIVED",
    setup: "An empty gym on 1 February, a single balloon left on the floor.",
    punchline: "New year, same me, one direct debit.",
    author: HOUSE,
    laughScore: 5,
    laughs: 6,
    styles: ["Dry"],
    tags: ["seasonal", "clean"],
    notes: "Only works for about three weeks a year.",
  },
  {
    key: "nanette",
    format: "COMEDY_SPECIAL",
    status: "STAGE_READY",
    title: "Nanette",
    setup: "Hannah Gadsby builds tension through an hour of jokes, then questions what the jokes cost.",
    punchline: "It explains how a setup works, then refuses to release the tension.",
    author: "Hannah Gadsby",
    source: "Netflix",
    year: 2018,
    laughScore: 9,
    laughs: 11,
    durationSec: 69 * 60,
    styles: ["Dark", "Satire"],
    tags: ["special", "storytelling"],
  },
  {
    key: "kid-gorgeous",
    format: "COMEDY_SPECIAL",
    status: "STAGE_READY",
    title: "Kid Gorgeous at Radio City",
    setup: "John Mulaney performs polished stories about school assemblies, college and politics.",
    punchline: "Precise wording. One absurd image carries a whole political bit without naming its target.",
    author: "John Mulaney",
    source: "Netflix",
    year: 2018,
    laughScore: 9,
    laughs: 22,
    durationSec: 65 * 60,
    styles: ["Observational"],
    tags: ["special", "storytelling"],
  },
  {
    key: "baby-cobra",
    format: "COMEDY_SPECIAL",
    status: "STAGE_READY",
    title: "Baby Cobra",
    setup: "Ali Wong, heavily pregnant, on marriage, money and ambition.",
    punchline: "A late reveal makes you reinterpret the hour you just watched.",
    author: "Ali Wong",
    source: "Netflix",
    year: 2016,
    laughScore: 9,
    laughs: 20,
    durationSec: 60 * 60,
    styles: ["Observational", "Dark"],
    tags: ["special"],
  },
  {
    key: "inside",
    format: "COMEDY_SPECIAL",
    status: "TESTING",
    title: "Inside",
    setup: "Bo Burnham writes, shoots and performs a musical special alone in one room.",
    punchline: "Songs set up the jokes, and the edit delivers them. The room itself becomes a running callback.",
    author: "Bo Burnham",
    source: "Netflix",
    year: 2021,
    laughScore: 10,
    laughs: 25,
    durationSec: 87 * 60,
    styles: ["Satire", "Tech", "Dark"],
    tags: ["special", "music"],
  },
  {
    key: "ca-phe",
    format: "ONE_LINER",
    status: "STAGE_READY",
    setup: "Bác sĩ bảo tôi phải bỏ cà phê vì mất ngủ.",
    punchline: "Tôi bỏ thật. Bỏ thêm đường, bỏ thêm đá.",
    author: HOUSE,
    laughScore: 8,
    laughs: 24,
    styles: ["Pun", "Dry"],
    tags: ["tiếng Việt", "food", "clean"],
  },
  {
    key: "ke-xe",
    format: "STANDUP_BIT",
    status: "TESTING",
    title: "Kẹt xe Sài Gòn",
    setup:
      "Sáng nào tôi cũng kẹt xe một tiếng.\nTôi quen luôn anh chạy xe bên cạnh.\nBiết tên con ảnh, biết ảnh nợ ngân hàng bao nhiêu.",
    punchline:
      "Bữa đó đường thông, tôi chạy một mạch tới công ty.\nTự nhiên thấy nhớ ảnh.",
    callbacks: "Cuối tuần tôi ra ngã tư đứng, coi ảnh có tới không.",
    author: HOUSE,
    laughScore: 9,
    laughs: 33,
    styles: ["Observational"],
    tags: ["tiếng Việt", "city", "clean"],
    notes: "Nghỉ một nhịp trước câu “Tự nhiên thấy nhớ ảnh”.",
  },
  {
    key: "hop-gap",
    format: "SATIRE_SKETCH",
    status: "IDEA",
    title: "Thông báo họp gấp",
    setup:
      "Kính gửi anh chị em,\nĐể tiết kiệm thời gian cho mọi người, công ty sẽ cắt giảm các cuộc họp không cần thiết.",
    punchline: "Mời anh chị em họp lúc 14:00 để thống nhất cuộc họp nào là không cần thiết.",
    author: HOUSE,
    laughScore: 7,
    laughs: 13,
    styles: ["Satire", "Dry"],
    tags: ["tiếng Việt", "office", "clean"],
  },
];

export const SEED_COLLECTIONS: {
  key: string;
  name: string;
  description: string;
  targetSec?: number;
  items: string[];
}[] = [
  {
    key: "open-mic",
    name: "5-Min Open Mic Set",
    description: "Open on the office, close on the onion.",
    targetSec: 300,
    items: ["standup-meeting", "password", "group-chat", "fridge", "will", "self-checkout"],
  },
  {
    key: "icebreakers",
    name: "Work-Safe Icebreakers",
    description: "Short, clean, and safe before the first coffee.",
    items: ["calendar", "password", "baker", "standing-desk", "bore"],
  },
  {
    key: "specials",
    name: "Best Stand-up Specials",
    description: "Hours worth studying twice.",
    items: ["kid-gorgeous", "baby-cobra", "nanette", "inside"],
  },
];

type SeedActivity = {
  type: ActivityType;
  /** Key of the item or setlist it happened to. */
  on: string;
  detail?: string;
  count?: number;
  hoursAgo: number;
};

export const SEED_ACTIVITY: SeedActivity[] = [
  { type: "LAUGHED", on: "password", count: 3, hoursAgo: 0.5 },
  { type: "STATUS_CHANGED", on: "ca-phe", detail: "Stage-ready", hoursAgo: 1 },
  { type: "ITEM_UPDATED", on: "self-checkout", hoursAgo: 2 },
  { type: "LAUGHED", on: "ke-xe", count: 5, hoursAgo: 3 },
  { type: "COLLECTION_UPDATED", on: "open-mic", hoursAgo: 4 },
  { type: "ITEM_CREATED", on: "hop-gap", hoursAgo: 5 },
  { type: "LAUGHED", on: "deploy-friday", count: 2, hoursAgo: 7 },
  { type: "STATUS_CHANGED", on: "standup-meeting", detail: "Testing", hoursAgo: 9 },
  { type: "ITEM_CREATED", on: "ke-xe", hoursAgo: 12 },
  { type: "LAUGHED", on: "earnest", hoursAgo: 14 },
  { type: "ITEM_UPDATED", on: "meditation", hoursAgo: 18 },
  { type: "ITEM_CREATED", on: "ca-phe", hoursAgo: 22 },
  { type: "COLLECTION_CREATED", on: "specials", hoursAgo: 26 },
  { type: "STATUS_CHANGED", on: "gym-january", detail: "Archived", hoursAgo: 30 },
  { type: "LAUGHED", on: "fridge", count: 4, hoursAgo: 33 },
  { type: "ITEM_CREATED", on: "inside", hoursAgo: 38 },
  { type: "ITEM_CREATED", on: "nanette", hoursAgo: 40 },
  { type: "COLLECTION_CREATED", on: "icebreakers", hoursAgo: 45 },
  { type: "STATUS_CHANGED", on: "password", detail: "Stage-ready", hoursAgo: 50 },
  { type: "ITEM_UPDATED", on: "wellness-memo", hoursAgo: 55 },
  { type: "LAUGHED", on: "calendar", count: 2, hoursAgo: 60 },
  { type: "COLLECTION_CREATED", on: "open-mic", hoursAgo: 70 },
  { type: "STATUS_CHANGED", on: "self-checkout", detail: "Stage-ready", hoursAgo: 76 },
  { type: "ITEM_CREATED", on: "group-chat", hoursAgo: 82 },
  { type: "ITEM_CREATED", on: "self-checkout", hoursAgo: 90 },
  { type: "ITEM_CREATED", on: "password", hoursAgo: 96 },
  { type: "ITEM_CREATED", on: "fridge", hoursAgo: 100 },
];
