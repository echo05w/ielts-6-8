/**
 * Authored writing prompts, set 2 (original text written for this programme).
 * Not IELTS examination questions. All figures are invented for practice.
 */
import type { WritingPrompt } from "@/lib/writing-prompts";

const SUMMARISE = "\n\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant.";

const t1 = (id: string, body: string): WritingPrompt => ({ id, task: "task1", prompt: body + SUMMARISE, minWords: 150, source: "authored" });
const t2 = (id: string, prompt: string): WritingPrompt => ({ id, task: "task2", prompt, minWords: 250, source: "authored" });

export const WRITING_BANK_2: WritingPrompt[] = [
  // ---- Task 1 (data described in text so it works without images) --------
  t1("t1-commute-modes", "The table shows how workers in one city travelled to work in 2005 and 2025 (percentage of workers).\n\nCar: 58% → 41%\nBus: 20% → 18%\nBicycle: 4% → 15%\nWalking: 12% → 14%\nTrain: 6% → 12%"),
  t1("t1-water-use", "The table shows average daily household water use (litres per person) in four countries in 2010 and 2025.\n\nCountry A: 310 → 260\nCountry B: 150 → 145\nCountry C: 90 → 120\nCountry D: 200 → 170"),
  t1("t1-online-shopping", "The line graph data below shows the percentage of retail sales made online in a country, 2015–2025.\n\n2015: 8%\n2017: 11%\n2019: 15%\n2020: 27%\n2021: 24%\n2023: 25%\n2025: 29%"),
  t1("t1-library-visits", "The table shows the number of visits (in thousands) to a city library, by purpose, in 2015 and 2025.\n\nBorrowing books: 420 → 210\nUsing computers: 150 → 190\nStudying: 120 → 260\nEvents and classes: 40 → 140"),
  t1("t1-coffee-production", "The table shows coffee production (thousand tonnes) in four regions in 2000, 2012 and 2024.\n\nRegion A: 900 → 1,200 → 1,500\nRegion B: 600 → 650 → 610\nRegion C: 200 → 380 → 720\nRegion D: 450 → 400 → 300"),
  t1("t1-age-population", "The table shows the population of a country by age group (percentage of total) in 1980, 2020 and projected for 2060.\n\n0–14 years: 32% → 18% → 13%\n15–64 years: 60% → 65% → 57%\n65+ years: 8% → 17% → 30%"),
  t1("t1-leisure-hours", "The table shows the average number of hours per week that men and women in one country spent on four leisure activities in 2024.\n\nWatching TV: men 12, women 10\nSport: men 4, women 2.5\nReading: men 2, women 4\nSocialising: men 6, women 7"),
  t1("t1-recycling-rates", "The table shows the percentage of household waste recycled in five cities in 2014 and 2024.\n\nCity A: 22% → 48%\nCity B: 35% → 40%\nCity C: 41% → 39%\nCity D: 15% → 30%\nCity E: 50% → 62%"),
  t1("t1-student-subjects", "The table shows the number of university students (in thousands) studying four subjects in 2004 and 2024.\n\nEngineering: 80 → 95\nBusiness: 110 → 160\nComputer science: 30 → 120\nHistory: 45 → 28"),
  t1("t1-energy-household", "The pie chart data below shows how energy is used in an average home in one country.\n\nHeating: 52%\nHot water: 18%\nCooking: 6%\nLighting: 4%\nAppliances and electronics: 20%"),
  t1("t1-tourist-arrivals", "The table shows international tourist arrivals (millions) to three countries, 2016–2024.\n\n2016: X 8.0, Y 5.5, Z 2.1\n2018: X 9.1, Y 5.9, Z 3.0\n2020: X 2.4, Y 1.6, Z 0.8\n2022: X 6.5, Y 4.2, Z 3.1\n2024: X 9.6, Y 6.0, Z 4.4"),
  t1("t1-smartphone-age", "The table shows the percentage of people in each age group who owned a smartphone in 2012 and 2024.\n\n16–24: 62% → 98%\n25–44: 48% → 96%\n45–64: 21% → 88%\n65+: 6% → 61%"),
  t1("t1-house-prices", "The table shows average house prices (thousand dollars) in four cities in 2010, 2017 and 2024.\n\nCity A: 210 → 290 → 410\nCity B: 180 → 200 → 230\nCity C: 320 → 300 → 340\nCity D: 150 → 230 → 260"),
  t1("t1-rainfall-temperature", "The table shows average monthly rainfall (mm) and temperature (°C) in one city.\n\nJanuary: 110 mm, 4°C\nApril: 60 mm, 12°C\nJuly: 20 mm, 27°C\nOctober: 95 mm, 15°C"),
  t1("t1-employment-sector", "The table shows the percentage of workers employed in three sectors in one country in 1970, 2000 and 2025.\n\nAgriculture: 35% → 12% → 5%\nManufacturing: 33% → 28% → 18%\nServices: 32% → 60% → 77%"),
  t1("t1-cinema-streaming", "The table shows the number of cinema tickets sold (millions) and the number of streaming subscriptions (millions) in a country, 2016–2024.\n\n2016: tickets 170, subscriptions 12\n2018: tickets 175, subscriptions 20\n2020: tickets 45, subscriptions 34\n2022: tickets 110, subscriptions 41\n2024: tickets 125, subscriptions 44"),
  t1("t1-process-paper", "The steps below describe how recycled paper is produced.\n\n1. Used paper is collected and taken to a recycling centre.\n2. It is sorted by type and grade.\n3. The paper is mixed with water and chemicals to make pulp.\n4. The pulp is cleaned and ink is removed.\n5. The pulp is pressed and dried on heated rollers.\n6. The new paper is rolled, cut and sent to manufacturers.\n\nSummarise the process by describing the main stages."),
  t1("t1-process-honey", "The steps below describe how honey is produced and packaged.\n\n1. Bees collect nectar from flowers.\n2. Nectar is stored in the hive, where water evaporates and it becomes honey.\n3. Beekeepers remove the frames containing honeycomb.\n4. Wax caps are cut off and the honey is extracted by spinning.\n5. The honey is filtered to remove wax and other particles.\n6. It is poured into jars, labelled and distributed.\n\nSummarise the process by describing the main stages."),
  t1("t1-map-town-centre", "The descriptions below show changes to a town centre between 2000 and today.\n\n2000: A car park in the centre; a row of small shops on the north side; a bus station to the east; a factory to the south.\nToday: The car park has become a pedestrian square with trees; the shops remain; the bus station has moved to the west and its old site is now flats; the factory has been replaced by a shopping centre with its own car park.\n\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant."),
  t1("t1-map-campus", "The descriptions below show a university campus in 2010 and after redevelopment in 2025.\n\n2010: A library in the centre; sports fields to the north; student housing to the east; a large car park to the west.\n2025: The library has been extended; half of the sports fields are now a new science building; student housing has doubled in size; the car park has been reduced and a cycle park added.\n\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant."),
  t1("t1-fast-food", "The table shows how often adults in one country ate fast food in 2014 and 2024 (percentage of adults).\n\nNever: 18% → 12%\nLess than once a month: 30% → 22%\n1–3 times a month: 34% → 38%\nOnce a week or more: 18% → 28%"),
  t1("t1-broadband-speed", "The table shows average home internet speeds (megabits per second) in urban and rural areas of one country.\n\n2014: urban 25, rural 6\n2018: urban 60, rural 14\n2022: urban 140, rural 38\n2025: urban 220, rural 85"),
  t1("t1-museum-ages", "The table shows the percentage of visitors to a science museum by age group in 2015 and 2025.\n\nUnder 12: 38% → 30%\n12–18: 12% → 10%\n19–35: 20% → 28%\n36–60: 22% → 22%\nOver 60: 8% → 10%"),
  t1("t1-household-spending", "The table shows how an average family in one country spent its income in 1995 and 2025 (percentage of spending).\n\nHousing: 24% → 33%\nFood: 22% → 14%\nTransport: 14% → 13%\nLeisure: 10% → 12%\nOther: 30% → 28%"),
  t1("t1-car-ownership", "The table shows the number of cars per 1,000 people in four countries in 2000 and 2024.\n\nCountry P: 450 → 520\nCountry Q: 120 → 310\nCountry R: 600 → 560\nCountry S: 30 → 140"),
  t1("t1-renewable-capacity", "The table shows installed wind and solar capacity (gigawatts) in one country, 2012–2024.\n\n2012: wind 5, solar 1\n2015: wind 9, solar 4\n2018: wind 14, solar 11\n2021: wind 20, solar 22\n2024: wind 26, solar 38"),
  t1("t1-obesity", "The table shows the percentage of children aged 10–11 classified as overweight in three regions in 2008 and 2024.\n\nNorth: 18% → 24%\nSouth: 15% → 17%\nCapital: 21% → 19%"),
  t1("t1-hospital-waiting", "The table shows the average waiting time (weeks) for routine operations at four hospitals in 2019 and 2024.\n\nHospital 1: 8 → 14\nHospital 2: 11 → 10\nHospital 3: 6 → 12\nHospital 4: 15 → 18"),

  // ---- Task 2 -------------------------------------------------------------
  t2("t2-university-free", "Some people believe that university education should be free for all students. Others think students should pay because they benefit personally. Discuss both views and give your own opinion."),
  t2("t2-advertising-children", "Advertising aimed at children should be banned. To what extent do you agree or disagree?"),
  t2("t2-online-learning", "Online courses are becoming more popular than classroom learning. Do the advantages of this development outweigh the disadvantages?"),
  t2("t2-ageing-population", "In many countries, the proportion of older people is increasing. What problems does this cause, and what solutions can you suggest?"),
  t2("t2-tourism-local", "International tourism brings many benefits, but it can also damage local communities. Discuss both sides and give your opinion."),
  t2("t2-city-vs-country", "More and more people are moving from the countryside to cities. What are the reasons for this, and is it a positive or negative development?"),
  t2("t2-celebrity-role", "Famous people have a responsibility to be good role models for young people. To what extent do you agree or disagree?"),
  t2("t2-plastic-tax", "Governments should tax plastic packaging heavily to reduce waste. To what extent do you agree or disagree?"),
  t2("t2-homework", "Some people think children should be given a lot of homework, while others think it does more harm than good. Discuss both views and give your opinion."),
  t2("t2-space-exploration", "Some people think that money spent on space exploration should be spent on problems on Earth instead. To what extent do you agree or disagree?"),
  t2("t2-unpaid-community", "Some people believe that all young people should do a period of unpaid community work. Do you agree or disagree?"),
  t2("t2-news-online", "Many people now get their news from social media rather than newspapers or television. Is this a positive or negative development?"),
  t2("t2-sport-funding", "Governments should spend money on sports facilities for the public rather than on training top athletes. To what extent do you agree or disagree?"),
  t2("t2-ai-jobs", "Some people think that artificial intelligence will create more jobs than it removes. Others believe it will lead to widespread unemployment. Discuss both views and give your opinion."),
  t2("t2-museums-free", "Museums and art galleries should be free to enter. To what extent do you agree or disagree?"),
  t2("t2-fast-fashion", "Clothes are now cheaper than ever, and many people buy new items frequently. What are the causes of this trend, and what are its effects?"),
  t2("t2-gap-year", "Some students take a year off between school and university to work or travel. Do the advantages of this outweigh the disadvantages?"),
  t2("t2-car-free-centres", "City centres should be closed to private cars. To what extent do you agree or disagree?"),
  t2("t2-parents-teachers", "Some people say parents are the most important teachers a child has. Others believe schools play a bigger role. Discuss both views and give your opinion."),
  t2("t2-animal-testing", "Testing medicines on animals is necessary for medical progress. To what extent do you agree or disagree?"),
  t2("t2-languages-disappearing", "Many languages are disappearing as people use more widely spoken ones. Is this a problem, and what, if anything, should be done?"),
  t2("t2-working-hours", "Many people work longer hours than in the past. What are the causes of this, and what can be done to improve work–life balance?"),
  t2("t2-cash-cashless", "Some countries are moving towards a cashless society. Do the advantages of this outweigh the disadvantages?"),
  t2("t2-competition-cooperation", "Some people think children should be taught to compete, while others believe they should learn to cooperate. Discuss both views and give your opinion."),
  t2("t2-healthy-eating-government", "Governments should make laws to encourage people to eat more healthily. To what extent do you agree or disagree?"),
  t2("t2-historic-buildings", "Some people think old buildings should be preserved, while others say they should be replaced by modern ones. Discuss both views and give your opinion."),
];
