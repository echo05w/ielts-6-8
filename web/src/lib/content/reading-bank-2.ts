/**
 * Authored reading passages, set 2 (original text written for this programme).
 * Not IELTS examination material. Each answer is explained by the sentence it relies on.
 */
import type { ReadingPassage } from "@/lib/reading-passages";
import { READING_BANK_3 } from "@/lib/content/reading-bank-3";

const SET_2: ReadingPassage[] = [
  {
    id: "desert-solar",
    title: "Cleaning the Desert Sun",
    source: "authored",
    paragraphs: [
      "Solar farms built in deserts receive more sunlight than almost anywhere else on Earth, yet they face an unexpected enemy: dust. A thin layer of sand on a panel can cut its output by a quarter within a few weeks. Operators have traditionally washed panels with water, which is expensive to transport to remote sites and scarce in dry regions.",
      "Engineers have therefore tested waterless methods. One uses soft rotating brushes mounted on robots that travel along each row of panels at night. Another applies an electric charge to the glass so that dust particles are pushed off without any contact. Laboratory trials of the second method removed most dust, although it worked less well when the air was humid.",
      "The choice between methods depends largely on cost. Robots require an initial investment but little water, while electric coatings are cheaper to install but have not yet been proven over many years outdoors. Several companies are now running trials of both on the same site to compare their performance directly.",
    ],
    questions: [
      { id: "ds1", type: "tfng", text: "Dust can reduce a solar panel's output by around 25 per cent in a few weeks.", answer: "TRUE", explanation: "Paragraph 1: a layer of sand 'can cut its output by a quarter within a few weeks'." },
      { id: "ds2", type: "mcq", text: "Why is washing panels with water a problem in deserts?", options: ["Water damages the panels", "Water is costly to bring and hard to find", "Washing must be done during the day", "Water leaves a layer of salt"], answer: 1, explanation: "Paragraph 1: water is 'expensive to transport to remote sites and scarce in dry regions'." },
      { id: "ds3", type: "tfng", text: "The cleaning robots work during daylight hours.", answer: "FALSE", explanation: "Paragraph 2: the robots travel along the rows 'at night'." },
      { id: "ds4", type: "mcq", text: "When was the electric-charge method less effective?", options: ["In strong wind", "When the air was humid", "At high temperatures", "On older panels"], answer: 1, explanation: "Paragraph 2: it 'worked less well when the air was humid'." },
      { id: "ds5", type: "tfng", text: "Electric coatings have already been tested successfully outdoors for many years.", answer: "FALSE", explanation: "Paragraph 3: they 'have not yet been proven over many years outdoors'." },
    ],
  },
  {
    id: "bilingual-brain",
    title: "Two Languages, One Mind",
    source: "authored",
    paragraphs: [
      "For much of the twentieth century, parents were sometimes advised to raise children in only one language, in the belief that two would cause confusion. Research since the 1960s has largely overturned this view. Children exposed to two languages from birth reach the main milestones of speech at roughly the same age as monolingual children.",
      "Some studies have gone further, claiming that bilingual people are better at switching between tasks because they constantly choose which language to use. These findings, however, have proved difficult to repeat. Larger studies have often found no clear advantage, and some researchers now argue that earlier results were affected by small samples.",
      "What is not disputed is the practical value of a second language. Bilingual speakers can communicate with more people, and in many countries they have access to a wider range of jobs. For families, the main challenge is consistency: children are more likely to keep a language if they hear it regularly from a parent or community.",
    ],
    questions: [
      { id: "bb1", type: "tfng", text: "Parents were once told that bringing up children with two languages might confuse them.", answer: "TRUE", explanation: "Paragraph 1: parents were advised to use one language 'in the belief that two would cause confusion'." },
      { id: "bb2", type: "tfng", text: "Bilingual children learn to speak much later than monolingual children.", answer: "FALSE", explanation: "Paragraph 1: they reach milestones 'at roughly the same age'." },
      { id: "bb3", type: "mcq", text: "What does the writer say about claims of better task-switching?", options: ["They have been confirmed many times", "They have been hard to repeat", "They apply only to adults", "They were invented by parents"], answer: 1, explanation: "Paragraph 2: 'these findings, however, have proved difficult to repeat'." },
      { id: "bb4", type: "mcq", text: "According to the passage, what helps a child keep a language?", options: ["Formal lessons at school", "Hearing it regularly from a parent or community", "Starting after the age of five", "Using only one language at home"], answer: 1, explanation: "Paragraph 3: children keep a language 'if they hear it regularly from a parent or community'." },
      { id: "bb5", type: "tfng", text: "Bilingual workers earn higher salaries in every country.", answer: "NOT GIVEN", explanation: "The passage mentions access to more jobs in many countries, not salaries everywhere." },
    ],
  },
  {
    id: "honeybee-decline",
    title: "Counting the Bees",
    source: "authored",
    paragraphs: [
      "Reports of falling bee numbers have become common, but the picture is more complicated than headlines suggest. Managed honeybee colonies, kept by beekeepers, have actually increased worldwide over the past fifty years, largely because demand for honey and crop pollination has grown. The species in greatest difficulty are often wild bees, many of which live alone rather than in hives.",
      "Wild bees face several pressures at once. The loss of flowering meadows removes their food, certain pesticides can impair their ability to find their way home, and a warming climate may mean that flowers open before the bees that depend on them have emerged. Scientists find it hard to say which factor matters most, because they usually act together.",
      "Some farmers are responding by leaving strips of wild flowers along the edges of fields. Early surveys suggest these strips attract a greater variety of bees, although it is not yet clear whether they increase total populations or simply bring existing bees into view.",
    ],
    questions: [
      { id: "hb1", type: "tfng", text: "The number of managed honeybee colonies has risen worldwide in recent decades.", answer: "TRUE", explanation: "Paragraph 1: managed colonies 'have actually increased worldwide over the past fifty years'." },
      { id: "hb2", type: "mcq", text: "Which group of bees is described as being in the most difficulty?", options: ["Honeybees kept in hives", "Wild bees, many of which live alone", "Bees used for honey production", "Bees imported from abroad"], answer: 1, explanation: "Paragraph 1: 'the species in greatest difficulty are often wild bees'." },
      { id: "hb3", type: "mcq", text: "How might a warmer climate harm wild bees?", options: ["Flowers may open before the bees emerge", "Bees may fly too far from home", "Hives may overheat", "Pesticides may become stronger"], answer: 0, explanation: "Paragraph 2: flowers may open 'before the bees that depend on them have emerged'." },
      { id: "hb4", type: "tfng", text: "Scientists agree that pesticides are the single most important cause of decline.", answer: "FALSE", explanation: "Paragraph 2: scientists 'find it hard to say which factor matters most'." },
      { id: "hb5", type: "tfng", text: "Flower strips have been proven to increase total bee populations.", answer: "FALSE", explanation: "Paragraph 3: it is 'not yet clear whether they increase total populations'." },
    ],
  },
  {
    id: "four-day-week",
    title: "The Four-Day Week Experiment",
    source: "authored",
    paragraphs: [
      "In recent years, a number of companies have tried reducing the working week from five days to four without cutting pay. The idea is that employees, given an extra day of rest, will work more efficiently during the remaining four. In one widely reported trial, around sixty firms took part for six months.",
      "Most participating companies reported that productivity stayed the same or improved, and staff described lower levels of stress. A large majority of the firms chose to continue the arrangement after the trial ended. Critics pointed out, however, that the companies had volunteered to take part and may have been unusually well suited to the change.",
      "The model also appears harder to apply in some sectors. Hospitals, schools and shops need people present for fixed hours, so a shorter week may require hiring additional staff. Supporters reply that flexible schedules, rather than everyone taking the same day off, could solve much of this problem.",
    ],
    questions: [
      { id: "fd1", type: "tfng", text: "In the trials described, employees' pay was reduced along with their hours.", answer: "FALSE", explanation: "Paragraph 1: the week was reduced 'without cutting pay'." },
      { id: "fd2", type: "mcq", text: "How long did the widely reported trial last?", options: ["Six weeks", "Three months", "Six months", "One year"], answer: 2, explanation: "Paragraph 1: around sixty firms took part 'for six months'." },
      { id: "fd3", type: "mcq", text: "What criticism of the trial is mentioned?", options: ["It included too few employees", "The firms chose to join and may have suited the change", "Productivity was not measured", "Staff were paid extra to take part"], answer: 1, explanation: "Paragraph 2: the companies 'had volunteered' and 'may have been unusually well suited'." },
      { id: "fd4", type: "tfng", text: "Most of the companies kept the four-day week after the trial.", answer: "TRUE", explanation: "Paragraph 2: 'a large majority of the firms chose to continue'." },
      { id: "fd5", type: "tfng", text: "Hospitals involved in the trial reported higher patient satisfaction.", answer: "NOT GIVEN", explanation: "Hospitals are mentioned only as a sector where the model is harder to apply." },
    ],
  },
  {
    id: "coral-gardening",
    title: "Gardening Under the Sea",
    source: "authored",
    paragraphs: [
      "Coral reefs cover less than one per cent of the ocean floor but support roughly a quarter of all marine species. Rising sea temperatures cause corals to expel the tiny algae that live inside them and supply most of their energy, a process called bleaching. If high temperatures last too long, the corals die.",
      "In response, marine biologists have developed 'coral gardening'. Small fragments of healthy coral are grown on underwater frames or in tanks and then attached to damaged reefs. Some projects select fragments from corals that survived previous heatwaves, hoping these are naturally more resistant.",
      "The method has clear limits. Replanting is slow and costly, so it can only restore small areas compared with the vast size of many reefs. Most scientists see it as a way to buy time rather than a solution: without cuts in the emissions that warm the oceans, replanted corals face the same threat as the originals.",
    ],
    questions: [
      { id: "cg1", type: "tfng", text: "Coral reefs occupy a large proportion of the ocean floor.", answer: "FALSE", explanation: "Paragraph 1: they cover 'less than one per cent'." },
      { id: "cg2", type: "mcq", text: "What happens during bleaching?", options: ["Corals grow too quickly", "Corals expel the algae that give them energy", "Algae cover the coral surface", "Fish leave the reef"], answer: 1, explanation: "Paragraph 1: corals 'expel the tiny algae that live inside them and supply most of their energy'." },
      { id: "cg3", type: "tfng", text: "Some projects use coral from colonies that survived earlier heatwaves.", answer: "TRUE", explanation: "Paragraph 2: some select fragments 'from corals that survived previous heatwaves'." },
      { id: "cg4", type: "mcq", text: "How do most scientists view coral gardening?", options: ["As a complete solution", "As a way to buy time", "As too harmful to continue", "As cheaper than reducing emissions"], answer: 1, explanation: "Paragraph 3: 'a way to buy time rather than a solution'." },
      { id: "cg5", type: "tfng", text: "Coral gardening has restored more than half of the world's damaged reefs.", answer: "FALSE", explanation: "Paragraph 3: it 'can only restore small areas'." },
    ],
  },
  {
    id: "street-lighting",
    title: "Switching Off the Lights",
    source: "authored",
    paragraphs: [
      "To save money and energy, several local councils have begun dimming or switching off some street lights in the middle of the night. Lighting can account for a significant share of a council's electricity bill, and modern systems allow individual lamps to be controlled remotely.",
      "The policy has raised concerns about safety. Residents have argued that darker streets will encourage crime and make road accidents more likely. A national study that compared areas with and without reduced lighting, however, found no overall increase in either crime or collisions, although the authors stressed that local conditions vary.",
      "There may also be environmental benefits. Artificial light at night disrupts the behaviour of many animals, including moths and bats, and can affect the sleep of people living nearby. Some councils now use warmer, lower-intensity lamps that are directed downwards, reducing the glow visible in the night sky.",
    ],
    questions: [
      { id: "sl1", type: "mcq", text: "Why have councils reduced street lighting at night?", options: ["To reduce crime", "To save money and energy", "Because of complaints about glare", "Because lamps were broken"], answer: 1, explanation: "Paragraph 1: it is done 'to save money and energy'." },
      { id: "sl2", type: "tfng", text: "Modern lighting systems make it possible to control lamps one by one from a distance.", answer: "TRUE", explanation: "Paragraph 1: systems 'allow individual lamps to be controlled remotely'." },
      { id: "sl3", type: "tfng", text: "The national study found a clear rise in road accidents where lights were reduced.", answer: "FALSE", explanation: "Paragraph 2: it found 'no overall increase in either crime or collisions'." },
      { id: "sl4", type: "mcq", text: "What did the study's authors emphasise?", options: ["That lighting should be increased", "That local conditions vary", "That residents were wrong", "That crime had fallen"], answer: 1, explanation: "Paragraph 2: 'the authors stressed that local conditions vary'." },
      { id: "sl5", type: "tfng", text: "Councils that dimmed lights saved more than half of their energy costs.", answer: "NOT GIVEN", explanation: "The passage says lighting is a 'significant share' of the bill but gives no savings figure." },
    ],
  },
  {
    id: "printing-houses",
    title: "Printing a House",
    source: "authored",
    paragraphs: [
      "Large 3D printers can now build the walls of a small house by laying down layer after layer of a special concrete mixture. A machine running continuously can complete the walls in a few days, a fraction of the time needed for traditional brick construction. Supporters see the technology as a way to provide affordable housing quickly.",
      "In practice, printing covers only part of the job. Roofs, windows, plumbing and electrical systems are still installed by hand, so the overall saving in time is smaller than the printing speed suggests. Building regulations in many countries were also written for conventional materials, and approving printed structures can take months.",
      "Costs vary widely between projects. Where labour is expensive, printing can reduce the total price, but the printers themselves are costly and must be transported to each site. Researchers are now testing local materials, such as soil mixed with natural binders, to make the process cheaper and less carbon-intensive than using cement.",
    ],
    questions: [
      { id: "ph1", type: "tfng", text: "A 3D printer can build the walls of a small house in a few days.", answer: "TRUE", explanation: "Paragraph 1: a machine 'can complete the walls in a few days'." },
      { id: "ph2", type: "mcq", text: "Why is the total time saving smaller than expected?", options: ["Printers often break down", "Many parts of the house are still built by hand", "The concrete takes weeks to dry", "Workers need special training"], answer: 1, explanation: "Paragraph 2: roofs, windows, plumbing and electrics 'are still installed by hand'." },
      { id: "ph3", type: "tfng", text: "Building regulations everywhere already include rules for printed houses.", answer: "FALSE", explanation: "Paragraph 2: regulations 'were written for conventional materials' and approval can take months." },
      { id: "ph4", type: "mcq", text: "Where is printing most likely to reduce the total price?", options: ["Where labour is expensive", "Where cement is cheap", "In very cold climates", "In large cities only"], answer: 0, explanation: "Paragraph 3: 'where labour is expensive, printing can reduce the total price'." },
      { id: "ph5", type: "tfng", text: "Printed houses last longer than brick houses.", answer: "NOT GIVEN", explanation: "The passage does not compare how long the houses last." },
    ],
  },
  {
    id: "sleep-teenagers",
    title: "Why Teenagers Stay Up Late",
    source: "authored",
    paragraphs: [
      "Parents often assume that teenagers go to bed late because of phones or social life. Biology plays a part as well. During adolescence, the body begins releasing the sleep hormone melatonin later in the evening, so many teenagers genuinely do not feel tired until close to midnight.",
      "Because school usually starts early, this shift can leave students short of sleep. Some school districts have experimented with later start times. In several of these, attendance improved and students reported feeling more alert in morning lessons, though changes in exam results were smaller and harder to measure.",
      "Later starts are not simple to arrange. Bus timetables, parents' working hours and after-school sports may all need to change. Sleep researchers add that screens still matter: bright light in the evening can delay melatonin even further, so the two explanations are not in competition.",
    ],
    questions: [
      { id: "st1", type: "tfng", text: "Teenagers' bodies start releasing melatonin later in the evening than before.", answer: "TRUE", explanation: "Paragraph 1: the body releases melatonin 'later in the evening' during adolescence." },
      { id: "st2", type: "mcq", text: "What improved in some districts with later start times?", options: ["Exam results rose sharply", "Attendance and morning alertness", "Teachers' pay", "Sports results"], answer: 1, explanation: "Paragraph 2: 'attendance improved and students reported feeling more alert'." },
      { id: "st3", type: "tfng", text: "Exam results improved dramatically after later start times.", answer: "FALSE", explanation: "Paragraph 2: changes in exam results 'were smaller and harder to measure'." },
      { id: "st4", type: "mcq", text: "According to sleep researchers, how are screens and biology related?", options: ["Screens matter more than biology", "Biology is the only cause", "Both can delay sleep, so the explanations do not compete", "Screens help teenagers sleep"], answer: 2, explanation: "Paragraph 3: evening light delays melatonin further, 'so the two explanations are not in competition'." },
      { id: "st5", type: "tfng", text: "Most countries have now moved school start times later.", answer: "NOT GIVEN", explanation: "The passage mentions some school districts only." },
    ],
  },
  {
    id: "museum-digital",
    title: "Museums Online",
    source: "authored",
    paragraphs: [
      "Over the last decade, many museums have photographed their collections and published the images online. Some have released them under licences that allow anyone to reuse the pictures freely, including for commercial purposes. One national gallery reported that its online visitors now outnumber those who come through its doors.",
      "Curators had worried that free images would reduce ticket sales. The evidence so far suggests the opposite: museums that opened their collections online have generally not seen a fall in physical visits, and some report that people arrive having already chosen which works they want to see.",
      "Digitisation is expensive, however. Fragile objects must be handled by specialists, and each item needs accurate information attached to its image. Smaller museums often lack the staff to do this, which means the online record of a country's heritage is weighted towards its largest institutions.",
    ],
    questions: [
      { id: "md1", type: "tfng", text: "Some museums allow their online images to be reused for commercial purposes.", answer: "TRUE", explanation: "Paragraph 1: some licences allow reuse 'including for commercial purposes'." },
      { id: "md2", type: "mcq", text: "What did one national gallery report?", options: ["Its ticket sales fell by half", "Online visitors outnumber physical visitors", "It stopped publishing images", "It charged for online access"], answer: 1, explanation: "Paragraph 1: 'its online visitors now outnumber those who come through its doors'." },
      { id: "md3", type: "tfng", text: "Free online images have caused a large fall in museum visits.", answer: "FALSE", explanation: "Paragraph 2: museums 'have generally not seen a fall in physical visits'." },
      { id: "md4", type: "mcq", text: "Why is the online record weighted towards large museums?", options: ["Large museums own more famous works", "Smaller museums lack staff to digitise", "Governments fund only large museums", "Small museums refuse to take part"], answer: 1, explanation: "Paragraph 3: 'smaller museums often lack the staff to do this'." },
      { id: "md5", type: "tfng", text: "Most digitised images are taken by volunteers.", answer: "NOT GIVEN", explanation: "The passage says fragile objects need specialists, but does not say who takes most images." },
    ],
  },
  {
    id: "urban-cycling",
    title: "Making Room for Bicycles",
    source: "authored",
    paragraphs: [
      "When a mid-sized city painted cycle lanes on its main roads, the number of cyclists barely changed. Several years later it replaced the paint with lanes physically separated from traffic by kerbs, and within two years cycling on those routes had more than doubled. Planners concluded that many potential cyclists had been put off by feeling unsafe.",
      "Local shopkeepers had opposed the change, fearing that removing parking spaces would reduce trade. A survey after the lanes opened found that shop takings had not fallen, partly because cyclists and pedestrians tend to visit local shops more often, even if they spend less on each visit.",
      "Not every route was a success. Lanes that ended suddenly at busy junctions were little used, and the city has since focused on building a connected network rather than isolated stretches.",
    ],
    questions: [
      { id: "uc1", type: "tfng", text: "Painted cycle lanes led to a large rise in cycling.", answer: "FALSE", explanation: "Paragraph 1: with painted lanes 'the number of cyclists barely changed'." },
      { id: "uc2", type: "mcq", text: "What happened after separated lanes were built?", options: ["Cycling fell", "Cycling more than doubled on those routes", "Car traffic doubled", "Shops closed"], answer: 1, explanation: "Paragraph 1: cycling on those routes 'had more than doubled'." },
      { id: "uc3", type: "mcq", text: "Why had shopkeepers opposed the lanes?", options: ["They disliked cyclists", "They feared losing parking would reduce trade", "The lanes blocked deliveries", "Construction was noisy"], answer: 1, explanation: "Paragraph 2: they feared 'removing parking spaces would reduce trade'." },
      { id: "uc4", type: "tfng", text: "Cyclists tend to spend less per visit but visit local shops more often.", answer: "TRUE", explanation: "Paragraph 2: they visit 'more often, even if they spend less on each visit'." },
      { id: "uc5", type: "tfng", text: "The city plans to remove all cycle lanes near junctions.", answer: "NOT GIVEN", explanation: "The city is building a connected network; removing lanes is not mentioned." },
    ],
  },
  {
    id: "food-waste",
    title: "Food That Never Gets Eaten",
    source: "authored",
    paragraphs: [
      "A large share of the food produced in the world is never eaten. In poorer countries most losses happen early, during harvesting, storage and transport, often because of a lack of refrigeration. In richer countries the greater part is thrown away by shops and households.",
      "Date labels add to the problem. Many consumers do not understand the difference between a 'use by' date, which concerns safety, and a 'best before' date, which concerns quality. As a result, food that is still safe to eat is often discarded. Some supermarkets have removed 'best before' dates from fresh fruit and vegetables to encourage shoppers to judge for themselves.",
      "Technology may help at both ends of the chain. Cheap solar-powered cold stores are reducing losses for farmers in some regions, while apps allow cafés and shops to sell unsold food at a discount at the end of the day.",
    ],
    questions: [
      { id: "fw1", type: "mcq", text: "In poorer countries, when is most food lost?", options: ["In households", "In restaurants", "During harvesting, storage and transport", "In supermarkets"], answer: 2, explanation: "Paragraph 1: 'most losses happen early, during harvesting, storage and transport'." },
      { id: "fw2", type: "tfng", text: "A 'best before' date is mainly about safety.", answer: "FALSE", explanation: "Paragraph 2: 'best before' concerns quality; 'use by' concerns safety." },
      { id: "fw3", type: "tfng", text: "Some supermarkets have taken 'best before' dates off fresh produce.", answer: "TRUE", explanation: "Paragraph 2: some 'have removed best before dates from fresh fruit and vegetables'." },
      { id: "fw4", type: "mcq", text: "How are solar-powered cold stores helping?", options: ["They reduce losses for farmers", "They lower supermarket prices", "They replace date labels", "They help cafés sell food"], answer: 0, explanation: "Paragraph 3: they are 'reducing losses for farmers in some regions'." },
      { id: "fw5", type: "tfng", text: "Apps for discounted food are now used by most cafés.", answer: "NOT GIVEN", explanation: "The passage says apps allow this; it does not say how many cafés use them." },
    ],
  },
  {
    id: "volcano-farming",
    title: "Farming in the Shadow of Volcanoes",
    source: "authored",
    paragraphs: [
      "Millions of people live close to active volcanoes, and many of them are farmers. The reason is the soil: volcanic ash breaks down into ground that is rich in minerals, and in some regions it supports two or three harvests a year.",
      "Living with the risk requires warning systems. Instruments that measure small earthquakes and changes in the shape of a mountain can indicate that an eruption is becoming more likely, sometimes weeks in advance. Even so, predictions are uncertain, and authorities must balance the danger of a late evacuation against the cost of moving people unnecessarily.",
      "Farmers are often reluctant to leave, because abandoning crops and animals can mean losing a year's income. Some governments now offer temporary shelters near the evacuation zone where livestock can be kept, which has increased the number of families willing to move when warned.",
    ],
    questions: [
      { id: "vf1", type: "tfng", text: "Volcanic soil can support more than one harvest a year in some regions.", answer: "TRUE", explanation: "Paragraph 1: it 'supports two or three harvests a year' in some regions." },
      { id: "vf2", type: "mcq", text: "What can instruments detect before an eruption?", options: ["Changes in rainfall", "Small earthquakes and changes in the mountain's shape", "Ash in the soil", "Rising river levels"], answer: 1, explanation: "Paragraph 2: instruments measure 'small earthquakes and changes in the shape of a mountain'." },
      { id: "vf3", type: "tfng", text: "Eruptions can now be predicted with complete accuracy.", answer: "FALSE", explanation: "Paragraph 2: 'predictions are uncertain'." },
      { id: "vf4", type: "mcq", text: "Why are farmers reluctant to evacuate?", options: ["They do not trust instruments", "Leaving crops and animals can cost a year's income", "Shelters are too far away", "They are not told about the danger"], answer: 1, explanation: "Paragraph 3: abandoning crops and animals 'can mean losing a year's income'." },
      { id: "vf5", type: "mcq", text: "What has made more families willing to move?", options: ["Higher fines", "Shelters where livestock can be kept", "Free new farms", "Better roads"], answer: 1, explanation: "Paragraph 3: shelters where livestock can be kept 'increased the number of families willing to move'." },
    ],
  },
  {
    id: "handwriting-notes",
    title: "Pen or Keyboard?",
    source: "authored",
    paragraphs: [
      "Students increasingly take lecture notes on laptops, which allow them to type faster than they can write. Some researchers have asked whether this speed is always an advantage. In one experiment, students who typed tended to copy the lecturer's words almost exactly, while those writing by hand, forced to be selective, summarised ideas in their own words.",
      "When tested on factual details soon afterwards, both groups performed similarly. On questions that required understanding of concepts, the handwriting group did somewhat better. The researchers suggested that the effort of summarising helped students process the material more deeply.",
      "Later attempts to repeat the study produced mixed results, and some found no difference at all. Most researchers now agree that the method of note-taking matters less than what students do with it: typing can be just as effective if students deliberately rephrase rather than transcribe.",
    ],
    questions: [
      { id: "hn1", type: "tfng", text: "Students who typed notes tended to write down the lecturer's exact words.", answer: "TRUE", explanation: "Paragraph 1: typists 'tended to copy the lecturer's words almost exactly'." },
      { id: "hn2", type: "mcq", text: "On which kind of question did the handwriting group do better?", options: ["Factual details", "Questions about concepts", "Spelling tests", "Multiple choice on dates"], answer: 1, explanation: "Paragraph 2: on conceptual questions 'the handwriting group did somewhat better'." },
      { id: "hn3", type: "tfng", text: "The typing group scored much lower on factual questions.", answer: "FALSE", explanation: "Paragraph 2: on factual details 'both groups performed similarly'." },
      { id: "hn4", type: "mcq", text: "What do most researchers now believe?", options: ["Handwriting is always better", "Laptops should be banned", "What students do with notes matters more than the method", "Typing is always better"], answer: 2, explanation: "Paragraph 3: 'the method of note-taking matters less than what students do with it'." },
      { id: "hn5", type: "tfng", text: "The original experiment involved over a thousand students.", answer: "NOT GIVEN", explanation: "The passage gives no sample size." },
    ],
  },
  {
    id: "glacier-water",
    title: "Rivers Fed by Ice",
    source: "authored",
    paragraphs: [
      "In several mountain regions, rivers depend on melting glaciers for much of their summer flow. As temperatures rise, glaciers melt faster, and for a time this actually increases the amount of water in the rivers below. Scientists call the moment when this extra flow reaches its maximum 'peak water'.",
      "After peak water, the flow begins to decline because the glaciers themselves are shrinking. Some river basins are thought to have passed this point already, while others may not reach it for several decades. The timing matters greatly to farmers and cities that rely on summer meltwater when rainfall is low.",
      "Communities are testing ways to adapt. In one high valley, villagers build cones of ice in winter by spraying water into freezing air; the cones melt slowly in spring, releasing water just when crops are planted. Such projects are small, but they show how local knowledge can be combined with engineering.",
    ],
    questions: [
      { id: "gw1", type: "tfng", text: "Faster glacier melting can initially increase river flow.", answer: "TRUE", explanation: "Paragraph 1: 'for a time this actually increases the amount of water'." },
      { id: "gw2", type: "mcq", text: "What does 'peak water' refer to?", options: ["The highest river level after a storm", "The point when extra meltwater flow is greatest", "The largest glacier in a region", "The rainy season"], answer: 1, explanation: "Paragraph 1: the moment when 'this extra flow reaches its maximum'." },
      { id: "gw3", type: "tfng", text: "Every river basin has already passed peak water.", answer: "FALSE", explanation: "Paragraph 2: some have, others 'may not reach it for several decades'." },
      { id: "gw4", type: "mcq", text: "How do the ice cones help villagers?", options: ["They provide drinking water in winter", "They release water slowly in spring when crops are planted", "They stop glaciers melting", "They generate electricity"], answer: 1, explanation: "Paragraph 3: the cones melt 'releasing water just when crops are planted'." },
      { id: "gw5", type: "tfng", text: "The ice cone projects are funded by national governments.", answer: "NOT GIVEN", explanation: "Funding is not mentioned." },
    ],
  },
];

export const READING_BANK_2: ReadingPassage[] = [...SET_2, ...READING_BANK_3];
