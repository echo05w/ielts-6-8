/**
 * Authored reading passages, set 3 (original text written for this programme).
 * Not IELTS examination material. Each answer is explained by the sentence it relies on.
 */
import type { ReadingPassage } from "@/lib/reading-passages";

export const READING_BANK_3: ReadingPassage[] = [
  {
    id: "noise-offices",
    title: "The Open-Plan Office",
    source: "authored",
    paragraphs: [
      "Open-plan offices, in which most employees share one large room, became popular partly because they were expected to encourage conversation and teamwork. They are also cheaper, since more people can fit into the same floor space.",
      "A study that tracked employees before and after their company moved to an open-plan layout found a surprising result: face-to-face conversations fell by around two-thirds, while email and messaging increased. The researchers suggested that people, lacking privacy, chose to communicate in ways that others could not overhear.",
      "Noise is the most common complaint. Background conversation is particularly distracting for tasks involving reading or writing. Many companies now provide quiet rooms and allow staff to book them, an arrangement sometimes described as 'activity-based working'.",
    ],
    questions: [
      { id: "no1", type: "tfng", text: "Open-plan offices are cheaper because more people fit into the same space.", answer: "TRUE", explanation: "Paragraph 1: 'more people can fit into the same floor space'." },
      { id: "no2", type: "mcq", text: "What happened to face-to-face conversation after the move?", options: ["It doubled", "It stayed the same", "It fell by about two-thirds", "It increased slightly"], answer: 2, explanation: "Paragraph 2: conversations 'fell by around two-thirds'." },
      { id: "no3", type: "mcq", text: "Why did employees use more email, according to the researchers?", options: ["They had faster computers", "They wanted privacy from being overheard", "Managers required it", "They worked from home more"], answer: 1, explanation: "Paragraph 2: people 'chose to communicate in ways that others could not overhear'." },
      { id: "no4", type: "tfng", text: "Background conversation is especially distracting for reading and writing tasks.", answer: "TRUE", explanation: "Paragraph 3: it is 'particularly distracting for tasks involving reading or writing'." },
      { id: "no5", type: "tfng", text: "Activity-based working has been shown to raise profits.", answer: "NOT GIVEN", explanation: "Profits are not mentioned." },
    ],
  },
  {
    id: "seed-banks",
    title: "Saving Seeds for the Future",
    source: "authored",
    paragraphs: [
      "Around the world, more than a thousand seed banks store samples of crop varieties so that they are not lost. The largest, built inside a mountain on a remote Arctic island, is designed to keep seeds frozen even if its cooling equipment fails, because the surrounding rock stays below zero all year.",
      "Seed banks are not only an insurance policy against global disaster. Plant breeders regularly request samples of old varieties that carry useful traits, such as resistance to drought or disease, and cross them with modern crops. In one case, samples deposited years earlier were withdrawn to rebuild a collection damaged by conflict.",
      "Storing seeds has limits. Some plants produce seeds that cannot survive drying and freezing, and must instead be kept as living plants in fields or as tissue in laboratories, which is far more expensive.",
    ],
    questions: [
      { id: "sb1", type: "tfng", text: "There are fewer than one hundred seed banks in the world.", answer: "FALSE", explanation: "Paragraph 1: 'more than a thousand seed banks'." },
      { id: "sb2", type: "mcq", text: "Why would seeds in the Arctic vault stay frozen if cooling failed?", options: ["They are stored in ice", "The surrounding rock is always below zero", "There is a backup generator", "The seeds are dried"], answer: 1, explanation: "Paragraph 1: 'the surrounding rock stays below zero all year'." },
      { id: "sb3", type: "mcq", text: "Why do plant breeders request old varieties?", options: ["To sell them", "For useful traits such as drought resistance", "To replace modern crops entirely", "For museum displays"], answer: 1, explanation: "Paragraph 2: old varieties 'carry useful traits, such as resistance to drought or disease'." },
      { id: "sb4", type: "tfng", text: "Seeds have been withdrawn from a seed bank to rebuild a damaged collection.", answer: "TRUE", explanation: "Paragraph 2: samples 'were withdrawn to rebuild a collection damaged by conflict'." },
      { id: "sb5", type: "tfng", text: "All plant seeds can be safely dried and frozen.", answer: "FALSE", explanation: "Paragraph 3: some seeds 'cannot survive drying and freezing'." },
    ],
  },
  {
    id: "tourism-limits",
    title: "Too Many Visitors",
    source: "authored",
    paragraphs: [
      "Some of the world's most popular destinations now receive more visitors than their residents can comfortably accommodate. In a number of historic city centres, short-term holiday rentals have replaced long-term housing, pushing up rents and changing the character of neighbourhoods.",
      "Authorities have tried several responses. One coastal city introduced a daily entry fee for day-trippers on busy dates. Others have limited the number of cruise ships allowed to dock, or capped the number of homes that can be let to tourists.",
      "Measuring success is difficult. Visitor numbers may fall in one place only to rise in a nearby town. Tourism also supports many jobs, so restrictions that are too strict can harm the people they are meant to protect. Many planners now speak of 'managing' rather than reducing tourism.",
    ],
    questions: [
      { id: "tl1", type: "tfng", text: "Short-term rentals have reduced the supply of long-term housing in some city centres.", answer: "TRUE", explanation: "Paragraph 1: rentals 'have replaced long-term housing'." },
      { id: "tl2", type: "mcq", text: "What did one coastal city introduce?", options: ["A ban on hotels", "A daily entry fee for day-trippers on busy dates", "Free public transport", "A tax on residents"], answer: 1, explanation: "Paragraph 2: it introduced 'a daily entry fee for day-trippers on busy dates'." },
      { id: "tl3", type: "tfng", text: "All cruise ships have been banned from historic cities.", answer: "FALSE", explanation: "Paragraph 2: some cities 'limited the number' of ships, not banned all." },
      { id: "tl4", type: "mcq", text: "Why is measuring success difficult?", options: ["Visitors may simply move to nearby towns", "Tourists refuse to answer surveys", "Fees are not collected", "Records are not kept"], answer: 0, explanation: "Paragraph 3: numbers 'may fall in one place only to rise in a nearby town'." },
      { id: "tl5", type: "tfng", text: "Most residents of historic cities want tourism to stop completely.", answer: "NOT GIVEN", explanation: "Residents' opinions are not reported." },
    ],
  },
  {
    id: "lab-meat",
    title: "Meat Without the Animal",
    source: "authored",
    paragraphs: [
      "Cultivated meat is produced by growing animal cells in large steel tanks rather than raising and slaughtering animals. A small sample of cells can, in theory, produce a very large quantity of meat. Supporters argue that the method could reduce land use and greenhouse gas emissions.",
      "Several obstacles remain. The nutrient liquid in which cells grow has been expensive, and producing meat with the texture of a steak, rather than minced meat, is technically harder. Independent studies also warn that the environmental benefit depends heavily on the source of the energy used to run the tanks.",
      "A small number of countries have approved cultivated meat for sale, while others have restricted or banned it. Surveys suggest consumers are curious but cautious, and price is likely to decide whether the product moves beyond a few restaurants.",
    ],
    questions: [
      { id: "lm1", type: "mcq", text: "How is cultivated meat produced?", options: ["From plants", "By growing animal cells in tanks", "From insects", "By cloning whole animals"], answer: 1, explanation: "Paragraph 1: 'growing animal cells in large steel tanks'." },
      { id: "lm2", type: "tfng", text: "Making cultivated meat with the texture of steak is easier than making minced meat.", answer: "FALSE", explanation: "Paragraph 2: steak texture 'is technically harder'." },
      { id: "lm3", type: "mcq", text: "What does the environmental benefit depend on, according to independent studies?", options: ["The type of animal", "The source of energy used", "The size of the tanks", "Consumer demand"], answer: 1, explanation: "Paragraph 2: it 'depends heavily on the source of the energy'." },
      { id: "lm4", type: "tfng", text: "Some countries have banned or restricted cultivated meat.", answer: "TRUE", explanation: "Paragraph 3: 'others have restricted or banned it'." },
      { id: "lm5", type: "tfng", text: "Cultivated meat is already cheaper than farmed meat.", answer: "NOT GIVEN", explanation: "The passage says price will matter but gives no comparison." },
    ],
  },
  {
    id: "ancient-roads",
    title: "Roads That Lasted",
    source: "authored",
    paragraphs: [
      "Some roads built two thousand years ago are still visible today. Their builders dug a deep trench and filled it with layers of different materials: large stones at the bottom, then gravel, and finally a surface of fitted paving stones. The layers allowed rainwater to drain away rather than soaking the ground beneath.",
      "The roads were straight wherever possible, which made travel faster for soldiers and officials. Milestones were placed at regular intervals, and inns along the routes offered food and fresh horses.",
      "Modern engineers still use the principle of layered construction, although with different materials. Ancient roads, however, carried much lighter loads than today's lorries, and this, as much as their design, explains why some have survived so long.",
    ],
    questions: [
      { id: "ar1", type: "tfng", text: "The surface layer of the roads was made of fitted paving stones.", answer: "TRUE", explanation: "Paragraph 1: 'finally a surface of fitted paving stones'." },
      { id: "ar2", type: "mcq", text: "What was the purpose of the layers?", options: ["To make the road wider", "To let rainwater drain away", "To mark distances", "To reduce noise"], answer: 1, explanation: "Paragraph 1: the layers 'allowed rainwater to drain away'." },
      { id: "ar3", type: "tfng", text: "The roads deliberately followed winding routes.", answer: "FALSE", explanation: "Paragraph 2: they 'were straight wherever possible'." },
      { id: "ar4", type: "mcq", text: "Besides their design, why have some ancient roads survived?", options: ["They were rebuilt often", "They carried much lighter loads", "They were made of metal", "They were rarely used"], answer: 1, explanation: "Paragraph 3: they 'carried much lighter loads than today's lorries'." },
      { id: "ar5", type: "tfng", text: "Inns along the roads were free for soldiers.", answer: "NOT GIVEN", explanation: "The passage does not say who paid at the inns." },
    ],
  },
  {
    id: "loneliness-cities",
    title: "Alone in a Crowd",
    source: "authored",
    paragraphs: [
      "It might seem that people in large cities, surrounded by others, would rarely feel lonely. Surveys suggest otherwise: in several countries, residents of big cities report loneliness at similar or higher rates than those in rural areas. Frequent moves, long working hours and small households all contribute.",
      "Loneliness is not only unpleasant. Long-term studies have linked it to poorer sleep and higher blood pressure, although researchers caution that poor health can also cause loneliness, so the direction of the link is not always clear.",
      "Some cities have begun treating loneliness as a public issue. Initiatives include community gardens, shared meals and schemes in which doctors can refer patients to social activities rather than, or alongside, prescribing medicine.",
    ],
    questions: [
      { id: "lc1", type: "tfng", text: "City residents always report less loneliness than rural residents.", answer: "FALSE", explanation: "Paragraph 1: they report it 'at similar or higher rates'." },
      { id: "lc2", type: "mcq", text: "Which factor is NOT mentioned as contributing to urban loneliness?", options: ["Frequent moves", "Long working hours", "Small households", "Air pollution"], answer: 3, explanation: "Paragraph 1 lists moves, working hours and small households; pollution is not mentioned." },
      { id: "lc3", type: "mcq", text: "Why do researchers say the link with health is not always clear?", options: ["Studies were too short", "Poor health can also cause loneliness", "Blood pressure is hard to measure", "People lie in surveys"], answer: 1, explanation: "Paragraph 2: 'poor health can also cause loneliness'." },
      { id: "lc4", type: "tfng", text: "Some doctors can refer patients to social activities.", answer: "TRUE", explanation: "Paragraph 3: doctors 'can refer patients to social activities'." },
      { id: "lc5", type: "tfng", text: "Community gardens have halved loneliness in the cities that built them.", answer: "NOT GIVEN", explanation: "No results for community gardens are given." },
    ],
  },
  {
    id: "rewilding",
    title: "Letting Nature Take Over",
    source: "authored",
    paragraphs: [
      "Rewilding is an approach to conservation that aims to restore natural processes rather than manage land closely. On one former farm, the owners stopped ploughing and introduced small herds of cattle, ponies and pigs to graze freely, imitating the wild animals that once lived there.",
      "Within fifteen years the land had changed dramatically. Thorny scrub spread, protecting young trees from grazing, and several rare bird species returned to breed. The owners earn income from tourism and from selling meat from the herds.",
      "Critics argue that land used for rewilding could be producing food, and that some rewilded areas look untidy to visitors used to farmland. Supporters reply that only a small share of land is involved and that recovering wildlife brings its own economic benefits.",
    ],
    questions: [
      { id: "rw1", type: "mcq", text: "What does rewilding aim to do?", options: ["Manage land more closely", "Restore natural processes", "Increase crop yields", "Remove all animals"], answer: 1, explanation: "Paragraph 1: it aims 'to restore natural processes rather than manage land closely'." },
      { id: "rw2", type: "tfng", text: "The owners continued ploughing part of the farm.", answer: "FALSE", explanation: "Paragraph 1: the owners 'stopped ploughing'." },
      { id: "rw3", type: "mcq", text: "How did thorny scrub help the land?", options: ["It fed the cattle", "It protected young trees from grazing", "It attracted tourists", "It improved the soil for crops"], answer: 1, explanation: "Paragraph 2: scrub spread, 'protecting young trees from grazing'." },
      { id: "rw4", type: "tfng", text: "The owners make money from tourism and meat sales.", answer: "TRUE", explanation: "Paragraph 2: income comes 'from tourism and from selling meat'." },
      { id: "rw5", type: "tfng", text: "Rewilding is planned for most farmland in the country.", answer: "NOT GIVEN", explanation: "Supporters say only a small share is involved; no national plan is mentioned." },
    ],
  },
  {
    id: "microplastics",
    title: "The Smallest Plastics",
    source: "authored",
    paragraphs: [
      "Microplastics are fragments of plastic smaller than five millimetres. Some are made small on purpose, such as beads once used in cosmetics, but most come from larger items that break down over time, including bottles, fishing nets and synthetic clothing, which sheds fibres when washed.",
      "These particles have been found from the deepest ocean trenches to mountain snow. Scientists are still studying their effects on health. Laboratory experiments show that very high doses can harm small marine animals, but the effects of the lower levels found in most environments are less certain.",
      "Several countries have banned plastic microbeads in cosmetics. Reducing other sources is harder. Washing machine filters can capture many clothing fibres, and some governments are considering making them compulsory in new machines.",
    ],
    questions: [
      { id: "mp1", type: "tfng", text: "Microplastics are pieces of plastic smaller than five millimetres.", answer: "TRUE", explanation: "Paragraph 1: they are 'smaller than five millimetres'." },
      { id: "mp2", type: "mcq", text: "Where do most microplastics come from?", options: ["Cosmetic beads", "Larger items breaking down", "Factories producing them deliberately", "Volcanic activity"], answer: 1, explanation: "Paragraph 1: 'most come from larger items that break down over time'." },
      { id: "mp3", type: "tfng", text: "The health effects of typical environmental levels are well established.", answer: "FALSE", explanation: "Paragraph 2: the effects of lower levels 'are less certain'." },
      { id: "mp4", type: "mcq", text: "What measure are some governments considering?", options: ["Banning synthetic clothing", "Compulsory filters in new washing machines", "Taxing fishing nets", "Cleaning ocean trenches"], answer: 1, explanation: "Paragraph 3: making filters 'compulsory in new machines'." },
      { id: "mp5", type: "tfng", text: "Microbeads in cosmetics are banned in every country.", answer: "FALSE", explanation: "Paragraph 3: 'several countries' have banned them, not every country." },
    ],
  },
  {
    id: "school-gardens",
    title: "Lessons in the Garden",
    source: "authored",
    paragraphs: [
      "A growing number of primary schools have created vegetable gardens where pupils plant, water and harvest crops. Teachers use the gardens for lessons in science and maths, measuring plant growth or calculating the area of beds.",
      "An evaluation of one programme found that pupils who took part were more willing to try vegetables they had grown themselves. The effect on eating habits at home was smaller, which the evaluators linked to the fact that families were not involved.",
      "Gardens require care during school holidays, when nobody is present. Successful schools often rely on parents or local volunteers to water the plants in summer. Without such support, several gardens were abandoned within two years.",
    ],
    questions: [
      { id: "sg1", type: "mcq", text: "How do teachers use the gardens?", options: ["Only for break times", "For science and maths lessons", "To grow food for sale", "For sports"], answer: 1, explanation: "Paragraph 1: 'for lessons in science and maths'." },
      { id: "sg2", type: "tfng", text: "Pupils were more willing to try vegetables they had grown.", answer: "TRUE", explanation: "Paragraph 2: they were 'more willing to try vegetables they had grown themselves'." },
      { id: "sg3", type: "tfng", text: "The programme greatly changed what pupils ate at home.", answer: "FALSE", explanation: "Paragraph 2: 'the effect on eating habits at home was smaller'." },
      { id: "sg4", type: "mcq", text: "Why were some gardens abandoned?", options: ["Pupils lost interest", "No one cared for them during holidays", "They cost too much", "Parents complained"], answer: 1, explanation: "Paragraph 3: without volunteers in the holidays, several gardens were abandoned." },
      { id: "sg5", type: "tfng", text: "The gardens were funded by local supermarkets.", answer: "NOT GIVEN", explanation: "Funding is not mentioned." },
    ],
  },
  {
    id: "deep-sea-mining",
    title: "Mining the Ocean Floor",
    source: "authored",
    paragraphs: [
      "Large areas of the deep ocean floor are scattered with rock nodules rich in metals such as nickel and cobalt, which are used in batteries. Mining companies argue that collecting these nodules could supply metals with less disturbance to people than land mines, since no one lives on the sea bed.",
      "Marine scientists are concerned. Deep-sea ecosystems recover extremely slowly: tracks made by a test vehicle decades ago are still visible, and the animals that lived there have not returned. Many species living around the nodules have not yet been described by science.",
      "An international authority is responsible for regulating mining in waters beyond national borders, but rules for commercial extraction have not been agreed. Some countries and companies have called for a pause until more research is done.",
    ],
    questions: [
      { id: "dm1", type: "mcq", text: "Why are the nodules valuable?", options: ["They contain gold", "They contain metals used in batteries", "They can be used as fuel", "They are used in building"], answer: 1, explanation: "Paragraph 1: they are rich in metals 'used in batteries'." },
      { id: "dm2", type: "tfng", text: "Mining companies say sea-bed mining would disturb fewer people than land mines.", answer: "TRUE", explanation: "Paragraph 1: 'less disturbance to people', since no one lives there." },
      { id: "dm3", type: "tfng", text: "Areas disturbed by a test vehicle decades ago have fully recovered.", answer: "FALSE", explanation: "Paragraph 2: tracks 'are still visible' and animals 'have not returned'." },
      { id: "dm4", type: "mcq", text: "What is true about rules for commercial extraction?", options: ["They were agreed long ago", "They have not yet been agreed", "Each company writes its own", "They ban all mining"], answer: 1, explanation: "Paragraph 3: rules 'have not been agreed'." },
      { id: "dm5", type: "tfng", text: "Most of the species near the nodules have already been studied in detail.", answer: "FALSE", explanation: "Paragraph 2: many species 'have not yet been described by science'." },
    ],
  },
  {
    id: "public-libraries",
    title: "What Libraries Are For",
    source: "authored",
    paragraphs: [
      "As more reading moves online, public libraries have been forced to rethink their role. Book loans have fallen in many places, yet visitor numbers in some renovated libraries have risen, because people come for reasons other than borrowing books.",
      "Modern libraries offer free internet access, help with job applications, children's reading groups and quiet places to study. For people without a computer at home, the library may be the only place to complete official forms that are now available only online.",
      "Funding remains a problem. Libraries are usually paid for by local authorities, whose budgets have been reduced in recent years. Some have survived by being run partly by volunteers, although librarians argue that volunteers cannot replace professional skills.",
    ],
    questions: [
      { id: "pl1", type: "tfng", text: "Book loans have increased in most public libraries.", answer: "FALSE", explanation: "Paragraph 1: 'book loans have fallen in many places'." },
      { id: "pl2", type: "mcq", text: "Why have visitor numbers risen in some renovated libraries?", options: ["They lend more books", "People come for reasons other than borrowing", "Entry is now free", "They opened cafés"], answer: 1, explanation: "Paragraph 1: people 'come for reasons other than borrowing books'." },
      { id: "pl3", type: "tfng", text: "For some people the library is the only place to complete online official forms.", answer: "TRUE", explanation: "Paragraph 2: it 'may be the only place' for those without a computer." },
      { id: "pl4", type: "mcq", text: "What concern do librarians raise about volunteers?", options: ["Volunteers are too expensive", "They cannot replace professional skills", "They work too few hours", "They are poorly trained in computers"], answer: 1, explanation: "Paragraph 3: 'volunteers cannot replace professional skills'." },
      { id: "pl5", type: "tfng", text: "National governments pay for most public libraries.", answer: "FALSE", explanation: "Paragraph 3: libraries are 'usually paid for by local authorities'." },
    ],
  },
  {
    id: "colour-perception",
    title: "Seeing in Colour",
    source: "authored",
    paragraphs: [
      "Humans see colour using three types of cone cell in the eye, each most sensitive to a different range of light. The brain compares signals from these cells to produce the colours we perceive. Many birds and insects have four or more types and can see ultraviolet light, which is invisible to us.",
      "Colour perception also depends on context. The same grey square can appear lighter or darker depending on the colours around it, because the brain adjusts for the apparent lighting. A widely shared photograph of a dress, which some people saw as blue and black and others as white and gold, showed how strongly these adjustments differ between individuals.",
      "Language may influence colour perception too. Some studies suggest that speakers of languages with separate words for light and dark blue distinguish those shades slightly faster, although the size of the effect is debated.",
    ],
    questions: [
      { id: "cp1", type: "mcq", text: "How many types of cone cell do humans normally have?", options: ["Two", "Three", "Four", "Five"], answer: 1, explanation: "Paragraph 1: humans use 'three types of cone cell'." },
      { id: "cp2", type: "tfng", text: "Some birds and insects can see ultraviolet light.", answer: "TRUE", explanation: "Paragraph 1: many birds and insects 'can see ultraviolet light'." },
      { id: "cp3", type: "mcq", text: "Why can the same grey square look different?", options: ["The eye is damaged", "The brain adjusts for the apparent lighting", "The square changes colour", "Screens vary"], answer: 1, explanation: "Paragraph 2: 'the brain adjusts for the apparent lighting'." },
      { id: "cp4", type: "tfng", text: "Everyone saw the dress in the photograph as the same colours.", answer: "FALSE", explanation: "Paragraph 2: some saw blue and black, others white and gold." },
      { id: "cp5", type: "tfng", text: "Researchers agree on how large the effect of language on colour perception is.", answer: "FALSE", explanation: "Paragraph 3: 'the size of the effect is debated'." },
    ],
  },
  {
    id: "remote-villages-internet",
    title: "Connecting Remote Villages",
    source: "authored",
    paragraphs: [
      "Laying fibre-optic cable to remote villages is often too expensive for commercial providers, because few customers live along each kilometre of cable. As a result, rural areas in many countries have slower internet access than towns.",
      "Satellite services have improved rapidly. Newer satellites orbit much closer to Earth than older ones, which reduces the delay in sending signals and makes video calls practical. Their equipment, however, is still more expensive than a standard home connection, and service can be affected by heavy rain.",
      "In some regions, communities have built their own networks. Volunteers install radio links between hilltops and share the cost among households. Such projects depend on local skills and enthusiasm, and several have later been taken over by regional providers once demand was proven.",
    ],
    questions: [
      { id: "rv1", type: "mcq", text: "Why do commercial providers avoid laying cable to remote villages?", options: ["The ground is too hard", "Few customers live along each kilometre", "Governments forbid it", "Villagers refuse"], answer: 1, explanation: "Paragraph 1: 'few customers live along each kilometre of cable'." },
      { id: "rv2", type: "tfng", text: "Newer satellites orbit further from Earth than older ones.", answer: "FALSE", explanation: "Paragraph 2: newer satellites 'orbit much closer to Earth'." },
      { id: "rv3", type: "tfng", text: "Satellite service can be affected by heavy rain.", answer: "TRUE", explanation: "Paragraph 2: 'service can be affected by heavy rain'." },
      { id: "rv4", type: "mcq", text: "What happened to several community networks?", options: ["They were closed by law", "They were taken over by regional providers", "They became free for everyone", "They switched to satellites"], answer: 1, explanation: "Paragraph 3: several 'have later been taken over by regional providers'." },
      { id: "rv5", type: "tfng", text: "Community networks are faster than fibre-optic cable.", answer: "NOT GIVEN", explanation: "No speed comparison is given." },
    ],
  },
];
