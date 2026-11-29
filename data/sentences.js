// Sentence structure drills: an English sentence and four Hungarian versions. Usually one is right;
// sometimes two are (Hungarian word order is flexible — the word just before the verb is the one
// that's stressed). The wrong versions must be genuinely broken (wrong case, wrong verb form, prefix in
// the wrong place, question word not before the verb…), never a valid-but-different order.
// Format:
//   English | right [/ also right (what it stresses)] | wrong / wrong… | why | other valid orders (gloss) / …
// Right + wrong options make four. The last field (more valid orders, shown after answering) is optional.
// "@2 Topic" starts a section at level 2.
export default `
@1 Being & describing
I am hungry. | Éhes vagyok. | Vagyok éhes. / Én éhes. / Éhes van. | The description comes first, then vagyok. Only he/she/it/they can drop the verb (Ő éhes.).
She is a teacher. | Ő tanár. | Ő van tanár. / Ő egy tanár van. / Ő tanárok. | "He/she is a …" has no van at all: Ő tanár.
The house is big. | A ház nagy. | A ház van nagy. / Ház nagy. / A ház nagyok. | No van in "X is (adjective)" when X is he/she/it: A ház nagy.
The houses are big. | A házak nagyok. | A házak nagy. / A nagyok házak. / A házak nagyak. | After the noun the adjective agrees in number (nagyok); before a noun it never changes (a nagy házak).
These are big houses. | Ezek nagy házak. | Ezek nagyok házak. / Ezek házak nagy. / Ez nagy házak. | An adjective in front of a noun stays singular: nagy házak.
I'm not tired. | Nem vagyok fáradt. | Vagyok nem fáradt. / Én nem fáradt. / Nincs fáradt vagyok. | Nem goes straight before the verb: Nem vagyok fáradt.
He isn't at home. | Nincs otthon. | Nem van otthon. / Otthon nincs van. / Nincs otthonban. | "Is not (there)" is nincs — never "nem van". Otthon (at home) takes no ending.
I have a dog. | Van egy kutyám. | Vagyok egy kutyám. / Én van egy kutyám. / Van egy kutyám van. | "Have" = van + a possessive ending: Van egy kutyám. | Nekem van egy kutyám. (I, for one, have a dog)
I don't have a car. | Nincs autóm. | Nem van autóm. / Nincs én autóm. / Nincs autóm van. | Negative "have" = nincs + possessive: Nincs autóm.
Do you have time? | Van időd? | Vagy időd? / Van időt? / Van te időd? | A yes/no question keeps the statement order: Van időd?
Where is the station? | Hol van az állomás? | Hol az állomás van? / Az állomás van hol? / Hol van állomás az? | The question word sits right before the verb: Hol van…?
What is your name? | Mi a neved? | Mi van neved? / Mi a te név? / Mi neved a? | "Your name" = a neved (possessive ending + article).
I'd like a coffee, please. | Kérek egy kávét. | Kérek egy kávé. / Kérem egy kávét. / Kérni egy kávét. | The object takes -t, and with "egy" the verb is indefinite: kérek. | Egy kávét kérek. (stress on the coffee: a coffee is what I'd like)
I see the dog. | Látom a kutyát. | Látok a kutyát. / Látom a kutya. / Látom kutyát a. | "The …" makes the object definite, so the verb is definite: látom.
I see a dog. | Látok egy kutyát. | Látom egy kutyát. / Látok egy kutya. / Egy látok kutyát. | "A/an …" → indefinite verb: látok.
Two coffees, please. | Két kávét kérek. | Két kávékat kérek. / Két kávék kérek. / Kettő kávék kérek. | After a number the noun stays singular, and "two" before a noun is két. | Kérek két kávét. (also natural)
I speak a little Hungarian. | Egy kicsit beszélek magyarul. | Egy kicsit beszélek magyar. / Egy kicsit magyarul beszélem. / Kicsit egy beszélek magyarul. | "Speak a language" = beszél + -ul/-ül: magyarul.
I live in Budapest. | Budapesten lakom. | Budapestben lakom. / Budapest lakom. / Budapestre lakom. | Most Hungarian towns take -n/-on/-en/-ön: Budapesten.
My mother is a doctor. | Az anyám orvos. | Az én anya orvos. / Az anyám van orvos. / Az anyám orvosok. | "My mother" = (az) anyám, and "is a …" needs no van.
Me too. | Én is. | Is én. / Is engem. / Is vagyok én. | Is comes right after the word it belongs to: Én is.
I'm going home. | Hazamegyek. | Hazamegyem. / Haza vagyok megyek. / Hazába megyek. | Haza (home) needs no ending, and megy has no definite form: hazamegyek.
The book is on the table. | A könyv az asztalon van. | A könyv az asztalban van. / A könyv az asztal van. / A könyv asztalon az van. | On a surface: -on/-en/-ön (az asztalon). -ban/-ben means inside.
There is a cat in the garden. | A kertben van egy macska. | A kertbe van egy macska. / Van a kertben macska egy. / A kert van egy macskában. | Where? → -ban/-ben (a kertben). -ba/-be means "into".
How old are you? | Hány éves vagy? | Hány évek vagy? / Hány éves van? / Hány év vagy te? | Age uses the adjective éves: Hány éves vagy?
We are Hungarian. | Magyarok vagyunk. | Magyarok vagyok. / Mi vagyunk magyar. / Magyarul vagyunk. | The verb agrees with "we" (vagyunk), and so does the description (magyarok).
Péter speaks Hungarian well. | Péter jól beszél magyarul. | Péter jó beszél magyarul. / Péter jól beszél magyar. / Péter jól beszéli magyarul. | "Well" is jól (jó is the adjective "good"), and a language you speak takes -ul/-ül.
The soup is very hot. | A leves nagyon forró. | A leves nagyon forrón. / A leves van nagyon forró. / A leves forró nagyon. | Noun + adjective needs no van; nagyon goes in front of the adjective.
These shoes are expensive. | Ez a cipő drága. / Ezek a cipők drágák. (several pairs) | Ez a cipők drágák. / Ezek a cipő drága. | A pair of shoes is one cipő in Hungarian. Ez/ezek must match the noun: ez a cipő, ezek a cipők.
I'm cold. | Fázom. | Fázom vagyok. / Én fázik. / Nekem fázom. | Being cold is a verb: fázom (I'm freezing). "Hideg vagyok" would mean you're cold to the touch! | Fázok. (very common in speech)
It's cold today. | Ma hideg van. | Ma hidegen van. / Ma hideg vannak. / Ma van hidegek. | For the weather you do need van: hideg van, meleg van. | Hideg van ma. (also natural)
I'm 25 years old. | Huszonöt éves vagyok. | Huszonöt évesek vagyok. / Huszonöt éves van. / Huszonöt évek vagyok. | Age = number + éves + vagyok.
Anna has a sister. | Annának van egy húga. (a younger sister) / Annának van egy nővére. (an older sister) | Anna van egy húga. / Annának van egy húg. | There's no plain "sister": húg is younger, nővér is older. "X has …" = X-nak/-nek + van + the possessive ending.
Do you have children? | Van gyereked? / Vannak gyerekeid? (assumes there may be several) | Vagy gyereked? / Van gyereket? | "Have" never takes -t: the thing you have is the subject of van.
We have a big flat. | Nagy lakásunk van. / Van egy nagy lakásunk. (the same, starting with van) | Nagy lakásunk vagyunk. / Van egy nagy lakásunkat. | "We have" = van + -unk/-ünk on the thing, and no -t.
It isn't far. | Nincs messze. | Nem van messze. / Nincs messzében. / Messze nincs van. | Nincs is "is not" for places and distances. | Nem messze van. (not far away, it is)

@1 Negation, is & sem
I don't speak German. | Nem beszélek németül. | Nem beszélek német. / Beszélek nem németül. / Nem beszélem németül. | Nem goes right before the verb. "Speak a language" is beszél + -ul/-ül, always indefinite. | Németül nem beszélek. (German is the one I don't speak)
We aren't hungry. | Nem vagyunk éhesek. | Nem vagyunk éhes. / Mi nem éhesek. / Nincsünk éhesek. | Nem + vagyunk, and with "we" the adjective is plural: éhesek.
The children aren't here. | A gyerekek nincsenek itt. | A gyerekek nem vannak itt. / A gyerekek nincs itt. / A gyerekek itt nincs vannak. | "Are not (there)" is nincsenek, the plural of nincs — never "nem vannak". | Nincsenek itt a gyerekek. (starting with the news)
There's no milk. | Nincs tej. | Nem van tej. / Nincs tejet. / Tej nincs van. | "There is no …" = nincs + the plain noun, with no -t. | Tej nincs. (as for milk, there's none)
I'm not a student. | Nem vagyok diák. | Vagyok nem diák. / Nem vagyok diákot. / Nincs diák vagyok. | Plain negation: nem right before vagyok. | Nem diák vagyok, hanem tanár. (it's not a student I am, but a teacher)
He's not Hungarian but Austrian. | Nem magyar, hanem osztrák. | Nincs magyar, hanem osztrák. / Nem magyar, hanem osztrákul. / Nem magyarul, hanem osztrák. | "Not X but Y" = nem X, hanem Y. Nationalities are plain adjectives, no van and no -ul.
Me neither. | Én sem. | Én is nem. / Én sem nem. / Sem én. | After a negative, "me too" turns into én sem. | Én se. (the casual spoken form)
Nobody is here. | Senki sincs itt. / Senki nincs itt. (just as common in speech) | Senki van itt. / Nincs senki van itt. | Hungarian negates twice: senki (nobody) + sincs or nincs. | Nincs itt senki. (neutral: there's nobody here)
I don't see anything. | Nem látok semmit. / Semmit sem látok. (stresses: nothing at all) | Látok semmit. / Nem látom semmit. | In a negative sentence "anything" is semmi(t), and the verb still gets nem or sem. Semmit is indefinite: látok. | Semmit nem látok. (also very common)
I never drink coffee. | Soha nem iszom kávét. / Sosem iszom kávét. (the same, shorter) | Soha iszom kávét. / Soha nem iszom kávé. | Soha (never) still needs nem — or use sosem. | Kávét soha nem iszom. (coffee is what I never drink)
My brother isn't here either. | A bátyám sincs itt. | A bátyám is nincs itt. / A bátyám sem van itt. / A bátyám nincs sem itt. | "Not … either" is sem, and sem + nincs fuse into sincs.
I'm coming too. | Én is jövök. | Is én jövök. / Én is jön. / Is jövök én. | Is follows the word it adds to: én is (me too). | Jövök én is. (casual)
Nothing happened. | Nem történt semmi. / Semmi sem történt. (stresses: nothing at all) | Történt semmi. / Semmi történt. | Double negation again: semmi + nem or sem. | Semmi nem történt. (also common)
I'm not going anywhere. | Nem megyek sehova. / Sehova sem megyek. (stresses: nowhere at all) | Megyek sehova. / Nem megyek sehol. | Sehova = nowhere (to); sehol = nowhere (at). Both need nem or sem.
Is Anna at home? | Anna otthon van? / Otthon van Anna? (the same, starting with "at home") | Anna otthonban van? / Anna otthon vagy? | A yes/no question keeps the statement's order; only the tone rises.
Where do you live? | Hol laksz? | Hol te laksz? / Hol lakik te? / Laksz hol? | The question word comes right before the verb, with nothing in between. | Te hol laksz? (and you, where do you live?)
What are you doing? | Mit csinálsz? | Mi csinálsz? / Mit te csinálsz? / Mit csinálod? | Mit + the indefinite verb, side by side. | Te mit csinálsz? (and you, what are you doing?)
Who is coming tonight? | Ki jön ma este? | Ki ma este jön? / Ki jönnek ma este? / Kit jön ma este? | Ki takes a singular verb and sits right before it. | Ma este ki jön? (tonight — who's coming?)
Péter is a doctor too. | Péter is orvos. | Is Péter orvos. / Péter orvos is van. / Péter is orvos van. | Is follows the word it belongs to (Péter is = Péter too), and "is a doctor" needs no van.

@2 Cases, possessives & definite verbs
I'm going to the shop. | Megyek a boltba. | Megyek a boltban. / Megyek boltba a. / Megyek a boltra. | Where to? → -ba/-be. Where? → -ban/-ben. | A boltba megyek. (the shop is where I'm going) / Elmegyek a boltba. (I'm popping out to the shop)
I'm at the doctor's. | Az orvosnál vagyok. | Az orvosban vagyok. / Az orvoshoz vagyok. / Orvosnál vagyok az. | At someone's place: -nál/-nél. (-hoz/-hez = to them.)
I'm going to the doctor. | Orvoshoz megyek. | Orvosnál megyek. / Orvosba megyek. / Orvoshoz megyem. | Going to a person: -hoz/-hez/-höz.
I'm coming from the station. | Az állomásról jövök. | Az állomáson jövök. / Állomásról az jövök. / Az állomásról jön vagyok. | Állomás takes the -n family: állomáson (at), állomásra (to), állomásról (from).
I'm travelling by train. | Vonattal utazom. | Vonatval utazom. / Vonattól utazom. / Vonatra utazom. | "By (means)" = -val/-vel, and the v copies a final consonant: vonat → vonattal.
I'm giving the book to Péter. | Péternek adom a könyvet. | Péternek adok a könyvet. / Péterhez adom a könyvet. / Péternek adom a könyv. | The receiver takes -nak/-nek; "the book" is definite, so: adom.
This is my brother's car. | Ez a bátyám autója. | Ez a bátyám autó. / Ez a bátyámnak autó. / Ez autója a bátyám. | Possession: owner first, then the thing with -a/-ja: a bátyám autója.
Whose bag is this? | Kié ez a táska? | Ki ez a táska? / Kié ez táska a? / Kiét ez a táska? | "Whose?" = kié?, and "this bag" = ez a táska (with the article).
I like this song. | Tetszik ez a dal. | Tetszem ez a dal. / Tetszik ezt a dalt. / Szeretek ez a dal. | With tetszik the thing you like is the subject: Tetszik ez a dal.
I don't like coffee. | Nem szeretem a kávét. | Nem szeretek a kávét. / Nem szeretem a kávé. / Szeretem nem a kávét. | Likes in general use "a" and the definite verb: szeretem a kávét.
I'm waiting for you. | Várlak. | Várok téged. / Várom téged. / Téged várom. | "I … you" is one ending: -lak/-lek. Várlak.
I love you. | Szeretlek. | Szeretem téged. / Szeretek téged. / Szeretlek engem. | "I … you" = -lak/-lek: szeretlek.
Can you help me? | Tudsz nekem segíteni? | Tudsz engem segíteni? / Tudod nekem segíteni? / Tudsz nekem segítesz? | Segít takes -nak/-nek (nekem), the helper verb stays indefinite, and the main verb is an infinitive.
I work on Monday. | Hétfőn dolgozom. | Hétfőben dolgozom. / Hétfő dolgozom. / Hétfőkor dolgozom. | Days of the week take -n/-on/-en/-ön: hétfőn.
The film starts at eight. | A film nyolckor kezdődik. | A film nyolcban kezdődik. / A film nyolc órán kezdődik. / A film kezdődik nyolc. | Clock times take -kor: nyolckor.
The keys are in my bag. | A kulcsok a táskámban vannak. | A kulcsok a táskámban van. / A kulcsok a táskámba vannak. / A kulcsok az én táska vannak. | A plural subject takes vannak; "in my bag" = a táskámban.
I can't find my phone. | Nem találom a telefonomat. | Nem találok a telefonomat. / Nem találom telefonomat a. / Találom nem a telefonomat. | "My phone" is definite, so the verb is definite (találom), and nem goes before it.
Do you speak English? | Beszélsz angolul? | Beszélsz angol? / Beszéled angolul? / Beszélsz angolnak? | Beszél + language-ul, with the indefinite verb: Beszélsz angolul?
I'm looking for the toilet. | A mosdót keresem. | A mosdót keresek. / A mosdó keresem. / Keresem mosdót a. | Definite object (a mosdót) → definite verb (keresem).
There are two cats in the room. | A szobában két macska van. | A szobában két macskák van. / A szobában két macska vannak. / A szobában kettő macskák vannak. | After a number: singular noun AND singular verb — két macska van.
My friends are coming tomorrow. | A barátaim holnap jönnek. | A barátaim holnap jön. / A barátom holnap jönnek. / Az én barátok holnap jönnek. | "My friends" = a barátaim (plural possessive), with a plural verb.
Come here! | Gyere ide! | Gyere itt! / Jöjj itt! / Gyere idebe! | Motion needs ide (to here); itt means "at this place".
The children are playing in the garden. | A gyerekek a kertben játszanak. | A gyerekek a kertben játszik. / A gyerekek a kertbe játszanak. / A gyerek a kertben játszanak. | Plural subject → plural verb; where? → -ban/-ben.
I drink my coffee with milk. | A kávét tejjel iszom. | A kávét tejvel iszom. / A kávét tejtől iszom. / A kávé tejjel iszom. | -val/-vel copies a final consonant: tej → tejjel. The object needs -t.
I'm sitting next to the window. | Az ablak mellett ülök. | Mellett az ablak ülök. / Az ablakban mellett ülök. / Az ablak mellettem ülök. | Postpositions come after the noun: az ablak mellett.
This is mine. | Ez az enyém. | Ez az én. / Ez enyémet. / Ez az enyémek. | "Mine" = az enyém.
We're going to Lake Balaton in summer. | Nyáron a Balatonra megyünk. | Nyárban a Balatonra megyünk. / Nyáron a Balatonban megyünk. / Nyáron a Balaton megyünk. | Seasons: nyáron. Going to the Balaton: a Balatonra.
I'm meeting Péter tomorrow. | Holnap találkozom Péterrel. | Holnap találkozom Pétert. / Holnap találkozom Péterhez. / Holnap Péterrel találkozni. | Találkozik takes -val/-vel: Péterrel. | Péterrel találkozom holnap. (it's Péter I'm meeting)
Are you coming with me? | Jössz velem? | Jössz engem? / Jössz én-vel? / Jössz velemmel? | "With me" = velem (case endings don't go on pronouns).
I'm afraid of dogs. | Félek a kutyáktól. | Félek a kutyákat. / Félek a kutyáktól van. / Félek kutyáktól a. | Fél (be afraid) takes -tól/-től.

@2 This & that take the ending too
I live in this house. | Ebben a házban lakom. | Ez a házban lakom. / Ebben a ház lakom. / Ezben a házban lakom. | Ez and az copy the noun's ending: ebben a házban (ez + -ben → ebben).
I'm talking about that film. | Arról a filmről beszélek. | Az a filmről beszélek. / Arról a film beszélek. / Azról a filmről beszélek. | Az + -ról becomes arról, and the noun keeps its own ending as well.
Give me that book! | Add ide azt a könyvet! | Add ide az a könyvet! / Add ide azt a könyv! / Adj ide azt a könyvet! | As an object both words take -t: azt a könyvet. A definite object needs the definite command: add.
I went there with that girl. | Azzal a lánnyal mentem oda. | Az a lánnyal mentem oda. / Azzal a lány mentem oda. / Azval a lánnyal mentem oda. | -val/-vel copies the last consonant: az → azzal, lány → lánnyal. | Oda azzal a lánnyal mentem. (that girl is who I went there with)
Do you know these people? | Ismered ezeket az embereket? | Ismered ezek az embereket? / Ismersz ezeket az embereket? / Ismered ezeket az emberek? | Both words carry the plural object ending, and "these" makes the object definite: ismered.
We're going to that restaurant. | Abba az étterembe megyünk. | Az az étterembe megyünk. / Abba az étterem megyünk. / Azba az étterembe megyünk. | Az + -ba becomes abba.
Who is that man? | Ki az a férfi? | Ki az férfi? / Ki a az férfi? / Ki az a férfi van? | "That man" = az a férfi: the demonstrative plus the article.
I like those flowers. | Tetszenek azok a virágok. | Tetszik azok a virágok. / Tetszenek azokat a virágokat. / Tetszenek az a virágok. | With tetszik the flowers are the subject, so the verb is plural: tetszenek.
The keys are on that table. | A kulcsok azon az asztalon vannak. | A kulcsok az az asztalon vannak. / A kulcsok azon az asztal vannak. / A kulcsok azon asztalon az vannak. | Az + -on becomes azon.
I got this from my grandmother. | Ezt a nagymamámtól kaptam. | Ez a nagymamámtól kaptam. / Ezt a nagymamámnak kaptam. / Ezt a nagymamámtól kaptok. | From a person: -tól/-től. "This" as an object is ezt. | A nagymamámtól kaptam ezt. (it was from my grandmother)
Put it in this box! | Tedd ebbe a dobozba! | Tedd ez a dobozba! / Tedd ebben a dobozba! / Tedd ebbe a doboz! | "Into" goes on both words: ebbe a dobozba.
I'm waiting for that bus. | Arra a buszra várok. | Az a buszra várok. / Arra a busz várok. / Azra a buszra várok. | Vár (wait) takes -ra/-re, on both words: arra a buszra.

@2 Endings on pronouns
I'm thinking of you. | Rád gondolok. | Téged gondolok. / Rád gondolom. / Neked gondolok. | Gondol takes -ra/-re, and "you" + -ra/-re is rád.
I bought it for you. | Neked vettem. | Tenek vettem. / Neked vettelek. / Nekedet vettem. | "For you" = neked. Case endings don't go on pronouns; the pronoun forms come from the ending itself (nekem, neked, neki…).
She's sitting next to me. | Mellettem ül. | Mellett engem ül. / Én mellett ül. / Mellettemet ül. | Postpositions take the person ending: mellettem (next to me), mögötted (behind you)…
What do you know about him? | Mit tudsz róla? | Mit tudsz ő-ről? / Mit tudod róla? / Mit tudsz rólaja? | "About him/her" = róla. Mit goes with the indefinite tudsz.
I'm not afraid of you. | Nem félek tőled. | Nem félek téged. / Nem félek tőledet. / Tőled félek nem. | Fél takes -tól/-től: tőled.
Come with us! | Gyere velünk! | Gyere velünket! / Gyere minket! / Gyere velünk mi! | "With us" = velünk.
I'm going over to their place. | Hozzájuk megyek. | Hozzá megyek őket. / Őkhöz megyek. / Hozzájukba megyek. | To a person: -hoz/-hez → hozzám, hozzád, hozzá, hozzánk, hozzátok, hozzájuk.
I'm leaving without you. | Elmegyek nélküled. | Elmegyek nélkül téged. / Elmegyek te nélkül. / Elmegyek nélküledet. | Nélkül (without) takes the person ending: nélküled. | Nélküled megyek el. (it's without you that I'm going)
I'm proud of you. | Büszke vagyok rád. | Büszke vagyok rólad. / Büszke vagyok téged. / Büszke vagyok neked. | Büszke (proud) takes -ra/-re: rád.
He's angry with me. | Haragszik rám. | Haragszik engem. / Haragszik velem. / Haragszik nekem. | Haragszik takes -ra/-re: rám.
It suits you. | Jól áll neked. | Jól állsz neked. / Jól áll téged. / Jó áll neked. | "It suits you" = jól áll + neked.

@2 Word order: the spot before the verb
Péter went to the cinema yesterday. | Péter tegnap moziba ment. / Tegnap Péter ment moziba. (it was Péter who went) | Péter tegnap moziban ment. / Péter tegnap moziba menni. | Neutral order: who · when · moziba + ment. Whatever stands right before the verb is stressed, and moziba then moves behind it. | Tegnap ment Péter moziba. (it was yesterday that he went) / Moziba ment tegnap Péter. (it was the cinema he went to)
I bought bread at the shop. | Kenyeret vettem a boltban. / A boltban kenyeret vettem. (at the shop, bread is what I bought) | Kenyér vettem a boltban. / Kenyeret vettem a boltba. | A bare object like kenyeret sits right before the verb. | A boltban vettem kenyeret. (it was at the shop I bought it)
My sister lives in London. | A nővérem Londonban lakik. / Londonban lakik a nővérem. (starting with the place) | A nővérem Londonban lakom. / A nővérem Londonon lakik. | Foreign cities take -ban/-ben (Londonban); most Hungarian towns take -n.
I'm reading a book. | Könyvet olvasok. / Egy könyvet olvasok. (a particular book) | Könyv olvasok. / Könyvet olvasom. | The bare object könyvet sits right before the verb, which stays indefinite. | Olvasok egy könyvet. (also natural)
Anna speaks four languages. | Anna négy nyelven beszél. / Anna négy nyelvet beszél. (also fine) | Anna négy nyelveken beszél. / Anna négy nyelvet beszéli. | After a number the noun stays singular: négy nyelven, négy nyelvet.
We'll meet at the station at six. | Hatkor találkozunk az állomáson. / Az állomáson találkozunk hatkor. (where comes first) | Hatkor találkozunk az állomásban. / Hatkor találkozzuk az állomáson. | Állomás takes -on; találkozik has no definite form.
I was born in Debrecen. | Debrecenben születtem. | Debrecenen születtem. / Debrecenben szültem. / Debrecen születtem. | Debrecen is one of the towns that take -ben. Születik (be born) → születtem; szültem means "I gave birth"!
Do you know where Péter is? | Tudod, hol van Péter? / Tudod, hogy hol van Péter? (with hogy, also fine) | Tudod, hol Péter van? / Tudsz, hol van Péter? | In the inner question hol stays right before van. "Know where…" uses the definite tudod.
I'm interested in music. | Érdekel a zene. / A zene érdekel. (music is what interests me) | Érdekelek a zenét. / Érdekel a zenét. | With érdekel the thing is the subject: it "interests me". | Érdeklődöm a zene iránt. (more formal: I take an interest in music)
I'm getting on the bus. | Felszállok a buszra. | Felszállok a buszba. / Felszállok a buszon. / Fel szállok a buszra. | Getting onto vehicles uses -ra/-re, and the prefix is written together with the verb.
I'm looking forward to the weekend. | Várom a hétvégét. / Alig várom a hétvégét. (I can hardly wait) | Várok a hétvégét. / Várom a hétvégére. | "The weekend" is definite: várom.

@3 Prefixes, questions & tenses
I'm not going in. | Nem megyek be. | Nem bemegyek. / Bemegyek nem. / Nem be megyek. | After nem the prefix jumps behind the verb: Nem megyek be. | Én nem megyek be. (I'm not going in — others may)
I want to go in. | Be akarok menni. | Be akarok megyek. / Akarok be menni. / Be akarom menni. | With a helper verb the prefix moves in front of it: Be akarok menni.
Come in! | Gyere be! | Bejöjj! / Gyere bent! / Jöjj bejön! | In commands the prefix goes after the verb: Gyere be!
When are you coming back? | Mikor jössz vissza? | Mikor visszajössz? / Mikor vissza jössz? / Mikor visszajönni? | After a question word the prefix moves behind the verb: Mikor jössz vissza?
Why didn't you call me? | Miért nem hívtál fel? | Miért nem felhívtál? / Miért nem fel hívtál? / Nem miért hívtál fel? | Miért nem + verb + prefix: Miért nem hívtál fel?
Don't forget it! | Ne felejtsd el! | Ne elfelejtsd! / Nem felejtsd el! / Ne felejted el! | Commands use ne (not nem), and the prefix follows the verb: Ne felejtsd el!
Sit down, please! | Ülj le, kérlek! | Leülj, kérlek! / Ülj be le, kérlek! / Le ülj, kérlek! | Command + prefix after the verb: Ülj le!
I can't come today. | Ma nem tudok jönni. | Ma nem tudom jönni. / Ma nem tudok jövök. / Ma nem tudok jönni nem. | "Can" = tud (indefinite) + infinitive: nem tudok jönni.
I have to go now. | Most mennem kell. | Most én kell menni. / Most mennék kell. / Most mennem kellek. | "I have to" = infinitive with -m + kell: mennem kell. Kell never changes.
Can I come in? | Bejöhetek? | Bejönhetek? / Bejöhetem? / Be tudok jöhet? | -hat/-het attaches to the stem jö-: bejöhetek.
I've already eaten. | Már ettem. | Már evettem. / Már ettam. / Már eszett. | The past of eszik is ett-: ettem (only "he/she ate" is evett).
What did you do yesterday? | Mit csináltál tegnap? | Mit csináltad tegnap? / Mi csináltál tegnap? / Mit tegnap csináltál? | Mit + indefinite verb, and the question word stays right before the verb.
I bought a new phone. | Vettem egy új telefont. | Vettem egy új telefon. / Vettem egy telefont új. / Vettem egy újat telefont. | Adjective before the noun, unchanged; only the noun gets -t: egy új telefont.
Did you see the film? | Láttad a filmet? | Láttál a filmet? / Láttad a film? / Láttad filmet a? | "The film" → definite verb (láttad) and -et on the noun.
If I had time, I would come. | Ha lenne időm, eljönnék. | Ha lenne időm, eljövök. / Ha van időm, eljönnék. / Ha lennék időm, eljönnék. | Both halves of an unreal "if" sentence use the conditional: lenne… eljönnék.
I think he's right. | Szerintem igaza van. | Szerintem igaz van. / Szerint én igaza van. / Szerintem igazat van. | "Be right" = igaza van (literally "has truth"); "I think" = szerintem.
I know that you're tired. | Tudom, hogy fáradt vagy. | Tudok, hogy fáradt vagy. / Tudom, fáradt hogy vagy. / Tudom, hogy vagy fáradt. | "Know that…" uses the definite tudom, and the hogy-clause keeps normal order.
The shop is open until six. | A bolt hatig van nyitva. | A bolt hatig van nyitott. / A bolt hatba van nyitva. / A bolt hatig nyitva vannak. | "Open" with van is nyitva; "until six" = hatig.
Where are you from? | Honnan jössz? | Hol jössz? / Honnan vagy jössz? / Honnan jönni? | Where from? = honnan.
Excuse me, where is the nearest pharmacy? | Elnézést, hol van a legközelebbi gyógyszertár? | Elnézést, hol a legközelebbi gyógyszertár van? / Elnézést, hol van a legközelebb gyógyszertár? / Elnézést, hol van legközelebbi a gyógyszertár? | Question word + verb together; "nearest" before a noun is the adjective legközelebbi.
I don't understand what you're saying. | Nem értem, mit mondasz. | Nem értek, mit mondasz. / Nem értem, mit mondod. / Nem értem, mondasz mit. | Understanding a what-clause → definite értem; mit + indefinite mondasz.
My name is Anna. | A nevem Anna. | Az én nevem van Anna. / A név Anna enyém. / Nevem van Anna. | "My name is…" = A nevem… (no van).
We met at the party. | A buliban találkoztunk. | A buliba találkoztunk. / A buliban találkoztuk. / Buliban a találkoztunk. | Where? → -ban/-ben, and találkozik has no definite form.
Shall we go for a coffee? | Elmegyünk kávézni? | Elmegyünk kávézik? / Elmegyünk kávézunk? / Megyünk el kávéba? | Going somewhere to do something: megy + infinitive (kávézni).
I'll call you later. | Később felhívlak. | Később felhívok téged. / Később felhívom téged. / Később fel hívlak. | "I'll call you" = felhívlak (-lak = I … you). | Majd felhívlak. (I'll call you some time)
Don't worry! | Ne aggódj! | Nem aggódj! / Ne aggódsz! / Ne aggódni! | Commands: ne + command form (aggódj).
I've been living here for two years. | Két éve lakom itt. | Két évek lakom itt. / Két éven lakom itt. / Két évben lakom itt. | "For X years (and still)" = X éve + present tense.

@3 Prefixes that split off
I called Anna. | Felhívtam Annát. | Fel hívtam Annát. / Felhívtam Annának. / Felhívtam Anna. | In a neutral sentence the prefix sits on the verb, written as one word. | Annát hívtam fel. (it was Anna I called)
I didn't call Anna. | Nem hívtam fel Annát. | Nem felhívtam Annát. / Nem hívtam fel Anna. / Felhívtam nem Annát. | After nem the prefix jumps behind the verb: nem hívtam fel. | Annát nem hívtam fel. (Anna is the one I didn't call)
When did you get up? | Mikor keltél fel? | Mikor felkeltél? / Mikor fel keltél? / Felkeltél mikor? | A question word takes the spot before the verb, and the prefix goes behind it: Mikor keltél fel?
Who opened the window? | Ki nyitotta ki az ablakot? | Ki kinyitotta az ablakot? / Ki nyitott ki az ablakot? / Ki ki nyitotta az ablakot? | Ki (who) + verb + the prefix ki (out/open). "The window" is definite: nyitotta.
I've already written my homework. | Már megírtam a házi feladatot. | Már írtam meg a házi feladatot. / Már meg írtam a házi feladatot. / Már megírtam a házi feladat. | Már (already) is not a focus, so the prefix stays on the verb: már megírtam.
I haven't done it yet. | Még nem csináltam meg. | Még nem megcsináltam. / Még megcsináltam nem. / Nem még csináltam meg. | Még nem works like nem: the prefix goes behind the verb.
Only Anna came. | Csak Anna jött el. | Csak Anna eljött. / Csak Anna el jött. / Csak Annát jött el. | Csak (only) puts Anna in focus, so the prefix moves behind the verb.
Even Péter came. | Még Péter is eljött. | Még Péter is jött el. / Még Péter eljött is. / Még is Péter eljött. | Is doesn't make a focus, so the prefix stays on the verb: Péter is eljött.
Don't go out! | Ne menj ki! | Ne kimenj! / Nem menj ki! / Ne mész ki! | "Don't" = ne + the command form + the prefix.
Turn off the TV! | Kapcsold ki a tévét! | Kikapcsold a tévét! / Kapcsolj ki a tévét! / Kapcsold a tévét ki! | In a command the prefix follows the verb, and "the TV" needs the definite form: kapcsold. | Kapcsold már ki a tévét! (impatient: turn it off already!)
Don't turn it off! | Ne kapcsold ki! | Ne kikapcsold! / Nem kapcsold ki! / Ne kapcsolod ki! | Ne + command + prefix.
I'll be right back. | Mindjárt visszajövök. | Mindjárt vissza jövök. / Mindjárt visszajönni. / Mindjárt visszajövöm. | A neutral statement keeps the prefix on the verb; jön has no definite form.
Why are you getting up so early? | Miért kelsz fel ilyen korán? | Miért felkelsz ilyen korán? / Miért kelsz ilyen korán fel? / Miért fel kelsz ilyen korán? | Miért + verb + prefix, then the rest.
Where did you put my keys? | Hova raktad el a kulcsaimat? / Hova tetted a kulcsaimat? (without a prefix, also fine) | Hova elraktad a kulcsaimat? / Hova el raktad a kulcsaimat? | Hova + verb + prefix. "My keys" is definite: raktad, tetted.
I didn't understand it. | Nem értettem meg. / Nem értettem. (simply: I didn't get it) | Nem megértettem. / Megértettem nem. | After nem the prefix goes behind the verb.
He didn't tell me where it is. | Nem mondta meg, hol van. | Nem megmondta, hol van. / Nem mondta meg, van hol. / Nem mondta meg, hol vagyok van. | Nem pushes meg behind the verb; in the hol-clause the verb follows hol.
Péter brought it back. | Péter visszahozta. / Péter hozta vissza. (it was Péter who brought it back) | Péter vissza hozta. / Péter visszahozott azt. | Neutral: visszahozta. Put Péter in focus and the prefix moves behind the verb.
Who brought it back? | Ki hozta vissza? | Ki visszahozta? / Ki vissza hozta? / Ki hozott vissza azt? | Ki + verb + prefix.
Close the door, please. | Csukd be az ajtót, légy szíves! | Becsukd az ajtót, légy szíves! / Csukj be az ajtót, légy szíves! / Csukd be az ajtó, légy szíves! | Command + prefix (be); "the door" needs the definite command csukd.
Don't close the door! | Ne csukd be az ajtót! | Ne becsukd az ajtót! / Nem csukd be az ajtót! / Ne csukod be az ajtót! | Ne + command + prefix.
I'm not getting off here. | Itt nem szállok le. / Nem itt szállok le. (it's not here I get off, it's somewhere else) | Itt nem leszállok. / Nem itt leszállok. | Nem pushes the prefix behind the verb. Nem itt denies just the place.
Did you eat the cake? | Megetted a tortát? | Meg etted a tortát? / Etted meg a tortát? / Megettél a tortát? | A yes/no question has no focus, so the prefix stays on the verb.
Who ate the cake? | Ki ette meg a tortát? | Ki megette a tortát? / Ki ette a tortát meg? / Ki evett meg a tortát? | Ki + verb + prefix; "the cake" is definite: ette.
I'm going to lie down for a bit. | Lefekszem egy kicsit. | Le fekszem egy kicsit. / Lefeküdni egy kicsit. / Lefekszem egy kicsi. | Neutral statement: prefix + verb as one word. "A bit" = egy kicsit (with -t). | Lefekszek egy kicsit. (common in speech)
Nobody came. | Senki sem jött el. / Senki nem jött el. (just as common) | Senki sem eljött. / Senki eljött. | Senki needs nem or sem, and that pushes the prefix behind the verb.
I haven't told anyone. | Senkinek nem mondtam el. / Senkinek sem mondtam el. (the same) | Senkinek nem elmondtam. / Senkinek elmondtam. | Negation → prefix behind the verb.
Write down the number! | Írd fel a számot! / Írd le a számot! (also fine) | Felírd a számot! / Írj fel a számot! | Command + prefix; "the number" is definite: írd.
Only then did I understand. | Csak akkor értettem meg. | Csak akkor megértettem. / Akkor csak értettem meg. / Csak akkor meg értettem. | Csak + a time puts the time in focus: verb first, then the prefix.
Not everyone came. | Nem mindenki jött el. | Nem mindenki eljött. / Nincs mindenki jött el. / Nem mindenki jöttek el. | Nem mindenki is a negation, so el goes behind the verb; mindenki is singular.
Everybody came. | Mindenki eljött. | Mindenki jött el. / Mindenki eljöttek. / Mindenki el jött. | Mindenki is neither a negation nor a focus, so the prefix stays: eljött. Mindenki is singular.
Hardly anyone came. | Alig jött el valaki. | Alig eljött valaki. / Alig valaki eljött. / Alig jöttek el valaki. | Alig (hardly) behaves like nem: the prefix moves behind the verb.
I almost fell over. | Majdnem elestem. | Majdnem estem el. / Majdnem el estem. / Majdnem elesni. | Majdnem (almost) does NOT push the prefix away — unlike nem and alig.

@3 Words that act like prefixes
I'm watching TV. | Tévét nézek. | Tévé nézek. / Tévét nézem. / Tévében nézek. | A bare object like tévét behaves like a prefix: it sits right before the verb, which stays indefinite. | Nézem a tévét. (watching the TV set, a specific programme)
I'm not watching TV. | Nem nézek tévét. | Nem tévét nézem. / Nem nézek tévé. / Nem nézem tévét. | Just like a prefix, the bare object moves behind the verb after nem. | Tévét nem nézek. (TV is something I don't watch) / Nem tévét nézek, hanem filmet. (it's not TV I'm watching, but a film)
We're going to the cinema. | Moziba megyünk. | Moziban megyünk. / Mozi megyünk. / Moziba menni mi. | The goal (moziba) acts like a prefix: right before the verb in a neutral sentence. | Elmegyünk moziba. (we're off to the cinema)
We're not going to the cinema. | Nem megyünk moziba. | Nem megyünk moziban. / Nem megyünk mozi. / Nincs megyünk moziba. | After nem the goal moves behind the verb, just like a prefix. | Nem moziba megyünk, hanem színházba. (it's not the cinema we're going to, but the theatre)
I'm writing a letter. | Levelet írok. / Egy levelet írok. (one particular letter) | Levél írok. / Levelet írom. | A bare object goes right before the verb; the verb stays indefinite.
Anna is going home. | Anna hazamegy. / Anna megy haza. (it's Anna who's going home) | Anna haza megy. / Anna hazamegyek. | Haza works like a prefix: hazamegy. With Anna in focus it moves behind the verb.
I'm not going home yet. | Még nem megyek haza. | Még nem hazamegyek. / Még nem megyek hazára. / Még nem megyek otthon. | Nem pushes haza behind the verb. Haza (home, as a goal) takes no ending.
I'm learning Hungarian. | Magyarul tanulok. / Tanulok magyarul. (also very common) | Magyar tanulok. / Magyarul tanulom. | A language you learn takes -ul/-ül; the verb stays indefinite.
Péter is cooking dinner. | Péter vacsorát főz. | Péter vacsora főz. / Péter vacsorát főzi. / Péter főz a vacsorát. | Bare object right before an indefinite verb. | Péter főzi a vacsorát. (he's cooking THE dinner — the one we're having)
Who's cooking dinner today? | Ki főz ma vacsorát? / Ma ki főzi a vacsorát? (today, who's cooking the dinner?) | Ki vacsorát főz ma? / Ki ma vacsorát főz? | Ki takes the spot right before the verb; the bare object goes after it.
I'm waiting for the bus. | A buszra várok. / Várom a buszt. (also fine) | A busznak várok. / A buszra várom. | Vár takes -ra/-re (buszra várok) or a definite object (várom a buszt).
They got married. | Összeházasodtak. | Össze házasodtak. / Házasodtak össze. / Összeházasodták. | Neutral: prefix + verb as one word; házasodik has no definite form. | Tavaly házasodtak össze. (it was last year they got married)

@4 Natural speech
I usually drink coffee in the morning. | Reggel kávét szoktam inni. | Reggel kávét szokok inni. / Reggel kávét szoktam iszom. / Reggel szoktam kávét iszok. | "Usually" = szoktam + infinitive (it looks past but means a habit). | Reggelente kávét szoktam inni. (in the mornings)
I usually get up at seven. | Hétkor szoktam felkelni. | Hétkor szoktam felkelek. / Hétkor szokok felkelni. / Hétben szoktam felkelni. | szoktam + infinitive; clock times take -kor.
I want you to stay. | Azt akarom, hogy maradj. | Azt akarom, hogy maradsz. / Akarom, hogy maradni. / Azt akarok, hogy maradj. | "Want someone to…" = azt akarom, hogy + command form (maradj).
Tell him to wait. | Mondd meg neki, hogy várjon. | Mondd meg neki, hogy vár. / Mondd meg neki, várni. / Mondj meg neki, hogy várjon. | Telling someone to do something: hogy + command form (várjon).
What should I do? | Mit csináljak? | Mit csináljam? / Mit kellene csinálok? / Mi csináljak? | "What should I…?" = mit + the I-form of the command (csináljak).
The man who lives here is a doctor. | Az a férfi, aki itt lakik, orvos. | Az a férfi, ami itt lakik, orvos. / Az a férfi, akit itt lakik, orvos. / Az a férfi, aki itt lakik, orvos van. | People take aki (things take ami); "is a doctor" needs no van.
This is the book I told you about. | Ez az a könyv, amiről beszéltem. | Ez az a könyv, amit beszéltem. / Ez az a könyv, ami beszéltem róla. / Ez az a könyv, amiről beszéltem róla. | "About which" = amiről; don't add róla on top.
I'm glad you came. | Örülök, hogy eljöttél. | Örülök, eljöttél hogy. / Örülök, hogy eljöttél van. / Örülök eljönni neked. | Örülök, hogy… + a normal clause.
It depends on the weather. | Az időjárástól függ. | Az időjárásra függ. / Az időjáráson függ. / Az időjárást függ. | Függ (depend) takes -tól/-től.
I miss you. | Hiányzol. | Hiányozlak. / Hiányzok téged. / Hiányozol engem. | Hungarian says "you are missing (to me)": Hiányzol.
I would have come if you had called. | Eljöttem volna, ha hívtál volna. | Eljöttem volna, ha hívnál. / Eljönnék volna, ha hívtál volna. / Eljöttem volna, ha hívtál. | Past unreal: both halves use past + volna.
You should rest. | Pihenned kellene. | Pihenned kell volna. / Pihensz kellene. / Kellene te pihenni. | "You should" = infinitive with -d + kellene.
Let's go home! | Menjünk haza! | Hazamenjünk! / Menjük haza! / Menjünk hazára! | "Let's…" = the we-form of the command, and the prefix follows: Menjünk haza!
The more you practise, the better. | Minél többet gyakorolsz, annál jobb. | Minél több gyakorolsz, annál jobb. / Annál többet gyakorolsz, minél jobb. / Minél többet gyakorolsz, jobb annál. | Minél … annál …, and "more" as an object is többet.
I didn't know you were here. | Nem tudtam, hogy itt vagy. | Nem tudtam, itt hogy vagy. / Nem tudtam, hogy itt vagy van. / Nem tudok volt, hogy itt vagy. | Hogy starts the clause; reported situations stay in the present (itt vagy).
Could you repeat that, please? (formal) | Megismételné, kérem? | Meg ismételné, kérem? / Megismételni, kérem? / Megismétlené, kérem? | Polite request = conditional (megismételné); the prefix is written together.
I've lost my keys. | Elvesztettem a kulcsaimat. | Elvesztettem a kulcsokaimat. / Elvesztettem kulcsaimat a. / Elvesztettem az én kulcsok. | "My keys" = a kulcsaim; as an object: a kulcsaimat.
He said he would come. | Azt mondta, hogy jön. | Azt mondta, hogy jönni. / Azt mondott, hogy jön. / Mondta azt, jön hogy. | "Say that…" = azt mondta (definite), and the reported verb stays present.
I have no idea where he is. | Fogalmam sincs, hol van. | Fogalmam sincs, van hol. / Nincs fogalmam sincs, hol van. / Fogalom sincs, hol van. | Fogalmam sincs = I have no idea; question word before the verb (hol van).
Can I open the window? | Kinyithatom az ablakot? | Kinyithatok az ablakot? / Kinyitom hat az ablakot? / Ki nyithatom az ablakot? | "The window" → definite: kinyithatom; the prefix is written together.
I've got used to it. | Megszoktam. | Megszokottam. / Szoktam meg. / Megszoktam azt van. | Megszok → past megszoktam.

@4 Helper verbs and the prefix
I want to watch this film. | Meg akarom nézni ezt a filmet. / Ezt a filmet meg akarom nézni. (this film — I want to see it) | Meg akarok nézni ezt a filmet. / Megakarom nézni ezt a filmet. | In a neutral sentence the prefix jumps in front of the helper verb: meg akarom nézni. "This film" makes akar definite.
I don't want to watch this film. | Nem akarom megnézni ezt a filmet. / Ezt a filmet nem akarom megnézni. (this film, I don't want to see) | Nem meg akarom nézni ezt a filmet. / Nem akarom nézni meg ezt a filmet. | After nem the helper comes first and the prefix stays on the infinitive: nem akarom megnézni.
Can you fix it? | Meg tudod javítani? | Meg tudsz javítani? / Megtudod javítani? / Meg tudod javít? | The prefix goes in front of tud, written separately (megtud is a different verb: "find out"). "It" makes tud definite: tudod.
I can't fix it. | Nem tudom megjavítani. | Nem meg tudom javítani. / Nem tudom javítani meg. / Nem tudom megjavít. | Nem + helper verb + the whole infinitive (megjavítani).
I have to clean the kitchen. | Ki kell takarítanom a konyhát. / A konyhát ki kell takarítanom. (the kitchen — I have to clean it) | Kell kitakarítanom a konyhát. / Ki kellek takarítani a konyhát. | Kell also pulls the prefix in front: ki kell takarítanom. Kell never takes a person ending; the infinitive does (-om).
You don't have to come. | Nem kell eljönnöd. / Nem muszáj eljönnöd. (also fine) | Nem kell jönnöd el. / Nem el kell jönnöd. | After nem kell the infinitive stays whole: eljönnöd.
I'm going to call him. | Fel fogom hívni. / Felhívom. (just as natural: the present often means the future) | Felfogom hívni. / Fel fogom felhívni. | With fog the prefix goes in front: fel fogom hívni.
I won't call him. | Nem fogom felhívni. / Nem hívom fel. (the same, in the present) | Nem fel fogom hívni. / Nem fogom hívni fel. | After nem fog the infinitive keeps its prefix: felhívni.
I'll never forget it. | Soha nem fogom elfelejteni. / Sosem felejtem el. (the same idea, in the present) | Soha nem fogom felejteni el. / Soha elfelejtem. | Soha needs nem; after the negation the infinitive keeps its prefix.
I'd like to try it. | Szeretném kipróbálni. / Ki szeretném próbálni. (also fine) | Szeretnék kipróbálni. / Ki szeretném próbál. | With szeretne both prefix positions are fine. "It" needs the definite szeretném.
Do you want to come in? | Be akarsz jönni? | Be akarsz jössz? / Beakarsz jönni? / Be akarod jönni? | Prefix + helper + infinitive. Coming in has no object, so akar stays indefinite.
We could go somewhere tonight. | Ma este elmehetnénk valahova. | Ma este el mehetnénk valahova. / Ma este elmenhetnénk valahova. / Ma este elmehetünk volna valahova. | "Could" = -hat/-het + the conditional: el-me-het-nénk.
You should have told me. | El kellett volna mondanod. / Meg kellett volna mondanod. (also fine) | Kellett volna elmondanod. / El kellett volna mondod. | The prefix goes in front of kellett volna; the infinitive takes your ending: mondanod.
I can't fall asleep. | Nem tudok elaludni. | Nem el tudok aludni. / Nem tudok aludni el. / Nem tudom elaludni. | Nem + tud + the infinitive with its prefix. Falling asleep has no object: tudok.
I'll have to go back. | Vissza kell majd mennem. / Majd vissza kell mennem. (also fine) | Kell majd visszamennem. / Vissza kell majd megyek. | Vissza jumps in front of kell; the infinitive takes the ending: mennem.
Who wants to try it? | Ki akarja kipróbálni? | Ki ki akarja próbálni? / Ki akarja próbálni ki? / Ki akarja kipróbál? | After a question word the helper verb comes first and the prefix stays on the infinitive.
I want to go home. | Haza akarok menni. | Hazaakarok menni. / Haza akarok megyek. / Haza akarom menni. | Haza behaves like a prefix and jumps in front of akarok.
I don't want to go home. | Nem akarok hazamenni. | Nem akarok menni haza. / Nem akarok hazamegyek. / Nem akarom hazamenni. | Nem + helper verb + hazamenni.

@4 Focus: who, when, which
I didn't do it, Péter did. | Nem én csináltam, hanem Péter. | Én nem csináltam, hanem Péter. / Nem csináltam én, hanem Péter. / Nem én csináltam, hanem Pétert. | "Not me but…" = nem én …, hanem …: nem goes right before the word it denies, and that word takes the spot before the verb.
Which one would you like? | Melyiket kéred? / Melyiket szeretnéd? (also fine) | Melyik kéred? / Melyiket kérsz? | Melyiket (which one) always takes the definite verb: kéred.
How many did you buy? | Hányat vettél? | Hányat vetted? / Hány vettél? / Hányat te vettél? | Hányat takes the indefinite verb: vettél.
Where did you put it? | Hova tetted? | Hova tettél? / Hova te tetted? / Tetted hova? | Hova + verb; "it" makes the verb definite: tetted.
Who did you meet? | Kivel találkoztál? | Kit találkoztál? / Kivel találkoztad? / Kivel te találkoztál? | Találkozik takes -val/-vel, so "who" is kivel.
What are you thinking about? | Mire gondolsz? / Min gondolkodsz? (what are you mulling over?) | Mit gondolsz rá? / Mire gondolod? | Gondol takes -ra/-re: mire? Gondolkodik takes -n: min?
What are you afraid of? | Mitől félsz? | Mit félsz? / Mitől félesz? / Mitől te félsz? | Fél takes -tól/-től: mitől?
Whose idea was it? | Kinek az ötlete volt? / Kié volt az ötlet? (also fine) | Kinek ötletje volt? / Kié ötlete volt? | "Whose X" = kinek az X-e (or kié az X).
I only drink water. | Csak vizet iszom. | Csak víz iszom. / Csak vízet iszom. / Csak vizet iszik én. | Víz → vizet (the vowel shortens), right before the verb with csak.
When does the shop open? | Mikor nyit ki a bolt? / Mikor nyit a bolt? (also fine) | Mikor kinyit a bolt? / Mikor a bolt nyit ki? | Mikor + verb + prefix; the subject comes after.
Why aren't you eating? | Miért nem eszel? | Miért eszel nem? / Nem miért eszel? / Miért nem eszik te? | Miért nem + verb.
Do you know who called? | Tudod, ki hívott? / Tudod, hogy ki hívott? (also fine) | Tudsz, ki hívott? / Tudod, hívott ki? | The ki-clause keeps ki right before its verb; tudod is definite.
I'm getting off at the next stop. | A következő megállónál szállok le. / A következő megállónál leszállok. (also fine, more neutral) | A következő megállónál le szállok. / A következő megálló szállok le. | Stress on the stop puts le behind the verb; in the neutral order leszállok stays one word.

@5 Advanced structures
I would have liked to ask something. | Szerettem volna kérdezni valamit. | Szerettem volna kérdezek valamit. / Szeretnék volna kérdezni valamit. / Szerettem volna valamit kérdezek. | Szerettem volna + infinitive — a polite way to raise something.
The window is open. | Az ablak nyitva van. | Az ablak nyitott van. / Az ablak nyit van. / Az ablak nyitva vannak. | With van use the -va/-ve form: nyitva van.
Despite the rain, we went for a walk. | Az eső ellenére elmentünk sétálni. | Annak ellenére az eső, elmentünk sétálni. / Az eső ellenére elmentünk sétál. / Az esőt ellenére elmentünk sétálni. | Noun + ellenére (no ending on the noun); go to do something = infinitive.
Instead of working, he's watching TV. | Ahelyett, hogy dolgozna, tévét néz. | Helyett dolgozni, tévét néz. / Ahelyett dolgozni, tévét néz. / Ahelyett, hogy dolgozna, tévét nézi. | Ahelyett, hogy + conditional; "tévét" without article → indefinite néz.
I'll go, provided that you come too. | Elmegyek, amennyiben te is jössz. | Elmegyek, amennyiben te jössz is. / Elmegyek, amennyiben is te jössz. / Elmegyek, amennyiben te is jönni. | Is follows the word it belongs to: te is.
The faster, the better. | Minél gyorsabban, annál jobb. | Annál gyorsabban, minél jobb. / Minél gyorsan, annál jól. / Minél leggyorsabban, annál jobb. | Minél + comparative, annál + comparative.
It turned out that he was lying. | Kiderült, hogy hazudott. | Kiderült, hazudott hogy. / Kiderült, hogy hazudott van. / Kiderültem, hogy hazudott. | Kiderült (it turned out) is impersonal, followed by hogy + clause.
I'm used to getting up early. | Hozzászoktam a korai keléshez. | Hozzászoktam a korai kelést. / Hozzászoktam a korai keléshoz. / Szoktam hozzá a korai keléshez. | Hozzászokik + -hoz/-hez/-höz (front vowels: keléshez).
Everyone who came got a present. | Mindenki, aki eljött, kapott ajándékot. | Mindenki, ami eljött, kapott ajándékot. / Mindenki, aki eljött, kaptak ajándékot. / Mindenki, aki eljött, kapott ajándék. | Mindenki is singular (kapott); people take aki.
We should have left earlier. | Korábban kellett volna elindulnunk. | Korábban kellene volna elindulnunk. / Korábban kellett volna elindulunk. / Korábban kell volna elindulnunk. | "Should have" = kellett volna + infinitive with a personal ending.
Write it down so you don't forget it. | Írd le, hogy ne felejtsd el! | Írd le, hogy nem felejted el! / Leírd, hogy ne felejtsd el! / Írd le, hogy ne elfelejtsd! | Purpose clauses use hogy ne + command form; prefixes follow the command.
Being tired, I went to bed early. | Fáradtan korán lefeküdtem. | Fáradt korán lefeküdtem. / Fáradtul korán lefeküdtem. / Fáradtan korán lefekszettem. | "Being tired" = fáradtan (adverb form); the past of lefekszik is lefeküdtem.

@5 Subtle prefix positions
I was just going in when the phone rang. | Épp mentem be, amikor megszólalt a telefon. | Épp be mentem, amikor megszólalt a telefon. / Épp mentem be, amikor szólalt meg a telefon. / Épp mentem be, amikor megszólalt a telefont. | An action in progress that gets interrupted can put the prefix behind the verb: épp mentem be (I was on my way in). The interruption itself is neutral: megszólalt.
As I was coming out of the shop, I saw Anna. | Ahogy jöttem ki a boltból, megláttam Annát. | Ahogy jöttem ki a boltból, láttam meg Annát. / Ahogy jöttem ki a boltba, megláttam Annát. / Ahogy jöttem ki a boltból, megláttam Anna. | Jöttem ki = I was coming out (in progress); megláttam = I caught sight of her (a single moment). | Ahogy kijöttem a boltból, megláttam Annát. (as soon as I came out)
And he actually did it. | Meg is csinálta. | Meg csinálta is. / Is megcsinálta. / Megis csinálta. | Is can slip in between a prefix and its verb: meg is csinálta (and he did do it).
I didn't even look at it. | Meg sem néztem. / Rá se néztem. (I didn't even glance at it) | Sem megnéztem. / Meg néztem sem. | "Not even" = sem placed between the prefix and the verb: meg sem néztem.
Don't even try it! | Meg se próbáld! / Meg ne próbáld! (don't you dare) | Se megpróbáld! / Ne meg próbáld! | For emphasis, se or ne can sit between the prefix and the verb.
I wonder whether he'll come. | Kíváncsi vagyok, hogy eljön-e. | Kíváncsi vagyok, ha eljön. / Kíváncsi vagyok, hogy -e eljön. / Kíváncsi vagyok, hogy eljön-e van. | "Whether" is the -e ending on the verb — never ha (ha only means "if" in a condition). | Vajon eljön? (casual: I wonder if he'll come)
I don't know whether he understood. | Nem tudom, hogy megértette-e. | Nem tudom, ha megértette. / Nem tudom, hogy-e megértette. / Nem tudok, hogy megértette-e. | Whether = -e on the verb; "know that/whether…" uses the definite tudom.
Ask him whether he's coming. | Kérdezd meg tőle, hogy jön-e. / Kérdezd meg, hogy jön-e. (also fine) | Kérdezd meg neki, hogy jön-e. / Kérdezd meg tőle, ha jön. | You ask FROM someone: tőle. Whether = -e.
He left without saying goodbye. | Elment anélkül, hogy elköszönt volna. | Elment nélkül, hogy elköszönt volna. / Elment anélkül elköszönni. / Elment anélkül, hogy köszönt volna el. | "Without doing" = anélkül, hogy + the conditional; the prefix stays on the verb (elköszönt).
The more I think about it, the less I understand it. | Minél többet gondolkodom rajta, annál kevésbé értem. | Minél több gondolkodom rajta, annál kevésbé értem. / Annál többet gondolkodom rajta, minél kevésbé értem. / Minél többet gondolkodom rajta, annál kevésbé értem van. | Minél … annál …: minél goes first, annál second.

@5 Clauses with hogy and friends
I don't know what to do. | Nem tudom, mit csináljak. | Nem tudom, mit csinálni. / Nem tudok, mit csináljak. / Nem tudom, csináljak mit. | "What to do" = mit + the I-form of the command (csináljak).
I told him to come in. | Mondtam neki, hogy jöjjön be. / Mondtam neki, hogy bejöjjön. (also correct, slightly more formal) | Mondtam neki, hogy jöjjön bent. / Mondtam őt, hogy jöjjön be. | The hogy-clause takes the command form; its prefix can follow it (jöjjön be) or stay on it (bejöjjön).
I'm looking for someone who speaks German. | Keresek valakit, aki beszél németül. | Keresek valakit, aki beszél német. / Keresem valakit, aki beszél németül. / Keresek valakit, ami beszél németül. | Valakit is indefinite (keresek), and people take aki.
I'm going to the doctor because I'm ill. | Orvoshoz megyek, mert beteg vagyok. | Orvoshoz megyek, mert vagyok beteg. / Orvoshoz megyek, mert beteg van. / Orvosnál megyek, mert beteg vagyok. | Going to a person: -hoz. The mert-clause has normal order: beteg vagyok.
If it rains, we'll stay at home. | Ha esik, itthon maradunk. / Ha esni fog, itthon maradunk. (also fine) | Ha esik, itthon maradnánk volna. / Ha esik, itthonban maradunk. | A real "if" uses the plain present (or future), no conditional. Itthon (at home, here) takes no ending.
I'd go if I could. | Elmennék, ha tudnék. | Elmennék, ha tudok. / Elmegyek, ha tudnék. / Elmennék volna, ha tudnék. | An unreal "if" uses the conditional in both halves: elmennék… tudnék.
When I was a child, I lived in Pécs. | Gyerekkoromban Pécsen laktam. / Amikor gyerek voltam, Pécsen laktam. (also fine) | Gyerekkoromban Pécsben laktam. / Amikor gyerek vagyok, Pécsen laktam. | Pécs takes -en (Pécsen). "As a child" = gyerekkoromban.
The girl I talked to is Anna's younger sister. | A lány, akivel beszéltem, Anna húga. | A lány, akit beszéltem, Anna húga. / A lány, akivel beszéltem, Anna húg. / A lány, amivel beszéltem, Anna húga. | Beszél valakivel → akivel; possession → Anna húga.
I've been waiting for an hour. | Egy órája várok. | Egy óra várok. / Egy órán várok. / Egy órák óta várok. | "For X (and still going)" = X + -ja/-je + present tense: egy órája várok. | Már egy órája várok. (I've already been waiting an hour)
He asked me where I live. | Megkérdezte, hol lakom. / Megkérdezte tőlem, hogy hol lakom. (also fine) | Megkérdezte nekem, hol lakom. / Megkérdezte, hol lakni. | You ask from someone (tőlem), and the inner question keeps the present: hol lakom.
It's important that you come. | Fontos, hogy eljöjj. | Fontos, hogy eljönni. / Fontos, eljöjj hogy. / Fontos van, hogy eljöjj. | After fontos, hogy takes the command form: eljöjj.
I'm not sure he's right. | Nem vagyok biztos benne, hogy igaza van. | Nem vagyok biztos benne, hogy igaz van. / Nem vagyok biztos rajta, hogy igaza van. / Nincs biztos benne, hogy igaza van. | Biztos vagyok benne (I'm sure of it): -ban/-ben. "Be right" = igaza van.
He talks as if he were the boss. | Úgy beszél, mintha ő lenne a főnök. / Úgy beszél, mintha ő volna a főnök. (volna = lenne) | Úgy beszél, mintha ő lennék a főnök. / Úgy beszél, ha ő lenne a főnök. | Mintha (as if) takes the conditional: lenne or volna.
`;
