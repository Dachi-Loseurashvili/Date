import "server-only";

export type PhotoAsset = {
  id: string;
  src: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
  chapter: string;
  rotation: number;
};

export const PHOTO_MANIFEST = [
  {
    id: "hero",
    src: "/versions/media/our-little-story/assets/memories/smile.jpg",
    width: 840,
    height: 1280,
    alt: "მე და ნინუცი ყვავილების თაიგულით",
    caption: "მე და ჩემი ყველაზე ლამაზი გოგო ♡",
    chapter: "ჩვენი საღამო",
    rotation: 0,
  },
  {
    id: "hands",
    src: "/versions/media/our-little-story/assets/memories/hands.jpg",
    width: 936,
    height: 1050,
    alt: "ჩვენი ხელები და ერთნაირი სამაჯურები",
    caption: "ძალიან ემოები",
    chapter: "ერთად",
    rotation: -2.2,
  },
  {
    id: "bouquet-kiss",
    src: "/versions/media/our-little-story/assets/memories/bouquet-kiss.jpg",
    width: 965,
    height: 1280,
    alt: "მე და ნინუცი ყვავილების თაიგულთან",
    caption: "ყვავილებიც და ჩემი ქალბატონიც ულამაზესი ♡",
    chapter: "ნინუცი, დაჩი და იასამნისფერი ყვავილები",
    rotation: 1.8,
  },
  {
    id: "garden-kiss",
    src: "/versions/media/our-little-story/assets/memories/garden-kiss.jpg",
    width: 852,
    height: 1280,
    alt: "ჩვენი კოცნა ბაღში",
    caption: "She's like the greatest person in the world, like an angel",
    chapter: "კიკვიძე და ჩვენ",
    rotation: -1.4,
  },
  {
    id: "film-one",
    src: "/versions/media/our-little-story/assets/memories/film-one.jpg",
    width: 1079,
    height: 1124,
    alt: "ჩვენი ერთად გადაღებული ფოტო",
    caption: "ჩვენ და ჩვენი ხარისხიანი ფოტოები :(",
    chapter: ":*",
    rotation: 2.4,
  },
  {
    id: "film-two",
    src: "/versions/media/our-little-story/assets/memories/film-two.jpg",
    width: 1080,
    height: 1132,
    alt: "ჩვენი მხიარული ფოტო ახლო ხედით",
    caption: "Exactly where I wanna be",
    chapter: "(აიფონის უხარისხო კამერა)",
    rotation: -2.8,
  },
  {
    id: "film-three",
    src: "/versions/media/our-little-story/assets/memories/film-three.jpg",
    width: 1079,
    height: 1097,
    alt: "ჩვენი კოცნა ღამით",
    caption: "არ მყოფნის შენი და ჩვენი მოგონებების ყურება",
    chapter: "მიყვარს შენი კოცნა და",
    rotation: 1.5,
  },
  {
    id: "sunlit-kiss",
    src: "/versions/media/our-little-story/assets/memories/sunlit-kiss.jpg",
    width: 608,
    height: 622,
    alt: "ჩვენი კოცნა დღის შუქზე",
    caption: "მინდა მთელი ცხოვრება შენი პომადები მატყო ლოყებზე და ტუჩებზე",
    chapter: "ბედნიერი დანი",
    rotation: -1.2,
  },
] as const satisfies readonly PhotoAsset[];

export type PhotoId = (typeof PHOTO_MANIFEST)[number]["id"];

export const MEMORY_SEQUENCE: readonly PhotoId[] = [
  "hands",
  "bouquet-kiss",
  "garden-kiss",
  "film-one",
  "film-two",
  "film-three",
  "sunlit-kiss",
];

export const PAGE_COPY = {
  heroEyebrow: "ჩვენი კრეატიული რომანტიკა :*",
  heroTitle: "ჩემი ყველაზე კარგი გოგოსთვის",
  heroBody:
    "ჩვენს არც თუ ისე ბევრ (ჯერჯერობით), მაგრამ საყვარელ ფოტოებს და მოგონებებს მოვუყარე თავი ერთად, ფოტოებს და მოგონებებს რომლებიც მაბედნიერებს",
  heroCta: "გავიხსენოთ ბაე",
  memoryEyebrow: "ჩვენი ბუნდოვანი ფოტოები",
  memoryTitle: "ფოტოები, რომლებსაც ყოველ დღე ვუყურებ ხოლმე",
  memoryBody:
    "ზოგი კარგია, უმეტესობა ბუნდოვანი, მაგრამ ყველა მიყვარს იმიტომ რომ ჩემს პრინცესასთან ვარ",
  interlude:
    "ამ ფოტოების ყურებისას ახლიდან ვხვდები ხოლმე რამდენად ბედნიერი ვარ რომ მყავხარ.",
  keepsakeEyebrow: "და...",
  keepsakeTitle: "სამი რაღაც რაც განსაკუთრებულად მიყვარს ;)",
  keepsakeBody:
    "სამივეს დააჭირე ჩემო პრინცესა, ბოლოს შენთვის კიდევ ერთი რაღაც მაქვს",
  letterLocked: "ჯერ სამივე გახსენი ♡",
  letterReady: "ახლა უკვე წერილიც შეგიძლია გახსნა ♡",
  letterButton: "გახსენი წერილი",
} as const;

export const KEEPSAKES = [
  {
    id: "light",
    symbol: "✦",
    label: "შენი ულამაზესი ღიმილი",
    hint: "დააჭირე და ნახე",
    note: "შენი ღიმილის დანახვა გულს მიხარებს და გულწრფელად მაბედნიერებს",
  },
  {
    id: "home",
    symbol: "♡",
    label: "შენთან ყოფნა",
    hint: "დააჭირე და ნახე",
    note: "შენთან ყოფნისას ყველა წუთი სასიამოვნოდ გადის, ძალიან სწრაფად და სასიამოვნოდ",
  },
  {
    id: "wish",
    symbol: "✿",
    label: "ჩვენი მომავალი",
    hint: "დააჭირე და ნახე",
    note: "მსიამოვნებს ფიქრი მომავალზე რომელიც შენს გარეშე არ წარმომიდგენია",
  },
] as const;

// The complete letter lives here so its wording stays easy to edit.
export const FINAL_LETTER = {
  eyebrow: "დააა ბოლოს...",
  title: "წერილი შენთვის",
  salutation: "ჩემს სიყვარულს, ნინუცის,",
  body: `იმდენი რამეა რისი თქმაც შენთვის მინდა რომ არც ვიცი ხოლმე საიდან დავიწყო, მაგრამ ყველაზე მარტივს და აშკარას გეტყვი: ჩემი ცხოვრება გაცილებით უფრო უკეთესი და ლამაზია შენს გამო. რაც გაგიცანი ყველა წუთი რაც ერთად გაგვიტარებია სასიამოვნო იყო და ჩემთვის კარგი მოგონებაა. პატარა რაღაცებიც კი რაც გითქვამს ან გაგიკეთებია და გგონია რომ ჩემთვის არაფერს ნიშნავდა შენგან ძალიან ბევრს ნიშნავს ჩემთვის და გახსენებაზეც კი მეღიმება ხოლმე.

მიყვარს ის შეგრძნება ორივე რომ ვხვდებით რომ ერთი და იგივე რაღაცაზე ვფიქრობდით, ვაკეთებდით ან გავაკეთეთ, იმის გაანალიზება რომ მართლა ჩემს მეორე ნახევართან ვარ. შენთან ყოფნისას და ლაპარაკისას ყოველ წამს ვგრძნობ თითქოს ჩემს თავს ველაპარაკები, ადამიანს რომელიც ჩემი ანარეკლივითაა ისე იდეალურად გვესმის ერთმანეთის. მაბედნიერებს ადამიანთან ყოფნა რომელსაც ჩემი სიხარულიც და წუხილიც გულწრფელად ესმის. მიყვარხარ და სასიამოვნოა ის რომ ასე მარტივად გამოგვდის ერთმანეთის გაგება.

რაც გაგიცანი ერთი დღეც კი არ გასულა შენზე ფიქრის გარეშე. გაღვიძებისას ჩემი პირველი, დაძინებისას ჩემი ბოლო ფიქრი ხარ და შენზე ფიქრიც კი მაბედნიერებს. რასაც არ უნდა ვაკეთებდე ან რაზეც არ უნდა ვფიქრობდე ყოველთვის საბოლოოდ შენამდე მოდის ჩემი ფიქრები. მუსიკას თუ ვუსმენ ლირიკებში გეძებ, სადმე თუ ვარ იმაზე მეფიქრება რამდენად უკეთესი იქნებოდა შენც რომ ჩემთან იყო.

მინდა ყოველთვის გახსოვდეს რომ მე გყავარ, ნინუცი. ყველა დღე იდეალური და საუკეთესო არ იქნება, ზოგჯერ ვიკამათებთ, რაღაცაზე ვერ შევთანხმდებით, ზოგჯერ შეიძლება ერთმანეთს გაუაზრებლად ვაწყენინოთ, მაგრამ რაც არ უნდა მოხდეს მინდა გახსოვდეს რომ ძალიან ბევრს ნიშნავ ჩემთვის და გყავს ადამიანი ვინც სულ გვერდში გედგება და ყოველთვის მაქსიმუმს ეცდება შენთვის იმიტომ რომ ყველაზე მეტად უყვარხარ ცუდ დღეებშიც და კარგ დღეებშიც.

კარგი წარმოსადგენია მომავალში, წლების მერე რომ ამ წერილს ახლიდან წავიკითხავთ ან გავიხსენებთ და გაგვეცინება იმაზე თუ რამდენი რამე გველოდებოდა წინ ერთად ამ წერილის მერე, რამდენი სასიამოვნო წუთი და ბედნიერი მოგონება თუნდაც მხოლოდ იმიტომ რომ ერთად ვიყავით. მაქამდე შეგიძლია reminder-ად შეინახო ეს წერილი, reminder-ად რომ რაც არ უნდა შეიცვალოს ცხოვრებაში ჩემი შენდამი გრძნობები უცვლელია, გასახსენებლად, რომ შენ ხარ ჩემთვის ყველაზე სასიამოვნო მოგონება, ყველაზე სასიამოვნო რამ აწმყოში და ყველაზე სასიამოვნო რამ ჩემს მომავალში და რაც მთავარია იმის გასახსენებლად, რომ მიყვარხარ.`,
  signOff: "",
  signature: "დაჩისგან",
} as const;

export function getPhoto(id: PhotoId): PhotoAsset {
  const photo = PHOTO_MANIFEST.find((item) => item.id === id);

  if (!photo) {
    throw new Error(`Unknown photo id: ${id}`);
  }

  return photo;
}
