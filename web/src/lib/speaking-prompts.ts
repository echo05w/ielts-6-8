/**
 * Authored speaking prompts (original text written for this programme).
 * Not official IELTS questions. Labelled "authored" wherever shown.
 *
 * Each cue card (Part 2) carries its own Part 3 discussion questions on the same theme, as in the
 * real test. Part 1 sets rotate separately, so the same cue card meets different Part 1 topics.
 */
export type CueCard = { id: string; topic: string; points: string[]; part3: string[] };
export type Part1Set = { id: string; topic: string; questions: string[] };

const cue = (id: string, topic: string, points: string[], part3: string[]): CueCard => ({ id, topic, points, part3 });

export const CUE_CARDS: CueCard[] = [
  cue("cue-first-job", "A job you would like to have in the future", ["what the job is", "what qualifications or skills it needs", "why you would enjoy it", "and explain whether you think it is realistic for you"], [
    "Do you think young people today have more opportunities than previous generations? Why?",
    "Should schools prepare students for specific jobs, or teach more general skills?",
    "How might automation change the kinds of jobs available in the future?",
  ]),
  cue("cue-local-place", "A place in your town or city that you like to visit", ["where it is", "what you can do there", "how often you go there and with whom", "and explain why it is important to you"], [
    "What makes a public space attractive to local people?",
    "Should cities spend more on parks or on roads? Why?",
    "How have towns in your country changed in the last twenty years?",
  ]),
  cue("cue-learning", "A time you learned something difficult", ["what you learned", "how you learned it", "what made it difficult", "and explain how you felt when you succeeded"], [
    "How might technology change the way people learn in the next twenty years?",
    "Is it better to learn from a teacher or to teach yourself? Why?",
    "Why do some adults find it hard to learn new skills?",
  ]),
  cue("cue-helpful-person", "A person who has helped you in an important way", ["who the person is", "how you know them", "what they did to help you", "and explain why this help mattered to you"], [
    "Why do some people volunteer to help others without being paid?",
    "Should helping neighbours be encouraged by governments? How?",
    "Do people help each other less in big cities than in small towns?",
  ]),
  cue("cue-book", "A book or article that made you think", ["what it was about", "when and why you read it", "what ideas it contained", "and explain how it changed your thinking"], [
    "Do you think people read less than in the past? Why?",
    "Should schools require students to read fiction?",
    "How do online articles differ from printed books as sources of information?",
  ]),
  cue("cue-journey", "A journey that did not go as planned", ["where you were going", "what went wrong", "how you dealt with the problem", "and explain what you learned from the experience"], [
    "Why do some people enjoy travelling while others prefer to stay at home?",
    "How could public transport in your country be improved?",
    "Will people travel more or less in the future? Why?",
  ]),
  cue("cue-tradition", "A tradition or celebration in your country", ["what it is", "when it happens", "what people do", "and explain why it is important to people"], [
    "Why do traditions change over time?",
    "Is it important for young people to keep traditions alive?",
    "How has globalisation affected local celebrations?",
  ]),
  cue("cue-decision", "An important decision you made", ["what the decision was", "when you made it", "what choices you had", "and explain whether you think it was the right decision"], [
    "At what age should young people be allowed to make major decisions for themselves?",
    "Do people make better decisions alone or in groups?",
    "Why do some people find decisions very difficult?",
  ]),
  cue("cue-technology", "A piece of technology you use every day", ["what it is", "how you use it", "how long you have had it", "and explain how your life would be different without it"], [
    "Has technology made people's lives less stressful or more stressful?",
    "Should children be limited in how much time they spend on devices?",
    "Which new technology will most change daily life in the next ten years?",
  ]),
  cue("cue-goal", "A goal you hope to achieve in the next few years", ["what the goal is", "why you chose it", "what you are doing to reach it", "and explain how you will feel if you achieve it"], [
    "Is it better to set ambitious goals or realistic ones?",
    "How do people's goals change as they get older?",
    "Should success be measured by money?",
  ]),
  cue("cue-skill", "A practical skill you would like to learn", ["what the skill is", "why you want to learn it", "how you would learn it", "and explain how it would be useful to you"], [
    "Are practical skills valued less than academic qualifications in your country?",
    "Should every school teach cooking and basic repairs?",
    "How has the internet changed the way people learn practical skills?",
  ]),
  cue("cue-building", "A building you find interesting", ["where it is", "what it looks like", "what it is used for", "and explain why you find it interesting"], [
    "Should old buildings be protected even if they are expensive to maintain?",
    "What makes a building good to live or work in?",
    "Do modern cities look too similar to each other?",
  ]),
  cue("cue-celebration-meal", "A meal you remember well", ["where you had it", "who you were with", "what you ate", "and explain why it was memorable"], [
    "How have eating habits changed in your country?",
    "Should governments do more to encourage healthy eating?",
    "Is it important for families to eat together?",
  ]),
  cue("cue-environment", "Something you do to protect the environment", ["what you do", "when you started doing it", "how difficult it is", "and explain why you think it is worthwhile"], [
    "Is protecting the environment mainly the responsibility of individuals or governments?",
    "Why do some people ignore environmental problems?",
    "Should products that harm the environment be taxed more heavily?",
  ]),
  cue("cue-team", "A time you worked in a team", ["what the task was", "who was in the team", "what your role was", "and explain whether the team worked well together"], [
    "What qualities make a good team leader?",
    "Do schools give students enough practice working in groups?",
    "Is it fair when one person in a team gets the credit?",
  ]),
  cue("cue-advice", "A piece of advice you received", ["who gave it", "what the advice was", "whether you followed it", "and explain how it affected you"], [
    "Why do people often ignore advice from their parents?",
    "Is advice from friends more useful than advice from experts?",
    "Has the internet made it easier or harder to find good advice?",
  ]),
  cue("cue-sport", "A sport or physical activity you enjoy", ["what it is", "when you started", "how often you do it", "and explain why you enjoy it"], [
    "Why do fewer adults than children take part in sport?",
    "Should professional athletes earn so much money?",
    "How can cities encourage people to be more active?",
  ]),
  cue("cue-change", "A change that improved your life", ["what the change was", "when it happened", "why it happened", "and explain how it improved your life"], [
    "Why are some people afraid of change?",
    "Which changes in society over the last fifty years have been most positive?",
    "Is change happening faster now than in the past?",
  ]),
  cue("cue-film", "A film or series you enjoyed recently", ["what it was", "what it was about", "who you watched it with", "and explain why you enjoyed it"], [
    "Do films influence the way young people behave?",
    "Is it better to watch films at the cinema or at home?",
    "Should governments support their national film industry?",
  ]),
  cue("cue-rule", "A rule at school or work that you disagreed with", ["what the rule was", "why it existed", "why you disagreed", "and explain what you did about it"], [
    "Why do organisations need rules?",
    "Should students have a say in school rules?",
    "When, if ever, is it acceptable to break a rule?",
  ]),
  cue("cue-shop", "A shop or market you often visit", ["where it is", "what it sells", "why you go there", "and explain how it compares with other shops"], [
    "Will online shopping replace physical shops completely?",
    "Why do some people prefer small local shops?",
    "Does advertising encourage people to buy things they do not need?",
  ]),
  cue("cue-childhood", "A happy memory from your childhood", ["what happened", "where you were", "who you were with", "and explain why it is a happy memory"], [
    "Is childhood today happier than in the past?",
    "How much free time should children have?",
    "What can adults learn from children?",
  ]),
  cue("cue-news", "A news story that interested you", ["what the story was", "where you heard about it", "why it interested you", "and explain what you thought about it"], [
    "Do people trust the news less than they used to?",
    "Should news focus more on positive stories?",
    "How has social media changed the way news is shared?",
  ]),
  cue("cue-gift", "A gift you gave to someone", ["what it was", "who you gave it to", "why you chose it", "and explain how the person reacted"], [
    "Is it better to give money or a chosen gift?",
    "Why do some people spend too much on gifts?",
    "Do gift-giving customs differ between generations?",
  ]),
  cue("cue-language", "A language other than English you would like to learn", ["which language", "why you want to learn it", "how you would learn it", "and explain how it would help you"], [
    "Should children start learning foreign languages at primary school?",
    "Will translation technology make language learning unnecessary?",
    "Why do some languages disappear?",
  ]),
  cue("cue-weather", "A time when the weather affected your plans", ["when it was", "what you had planned", "what the weather was like", "and explain what you did instead"], [
    "How does climate affect people's lifestyles in your country?",
    "Do you think extreme weather is becoming more common?",
    "How should cities prepare for extreme weather?",
  ]),
  cue("cue-saving", "Something you saved money to buy", ["what it was", "how long you saved", "how you saved", "and explain whether it was worth it"], [
    "Should schools teach young people how to manage money?",
    "Why do some people find it hard to save?",
    "Is it better to rent or to buy a home?",
  ]),
  cue("cue-art", "A piece of art, music or design you like", ["what it is", "where you saw or heard it", "what it is like", "and explain why you like it"], [
    "Should art and music be compulsory subjects at school?",
    "Should governments fund the arts?",
    "Is art created by computers real art?",
  ]),
  cue("cue-health", "A healthy habit you have or would like to have", ["what the habit is", "when you started or would start", "how it helps you", "and explain how easy it is to keep"], [
    "Why do people find it difficult to keep healthy habits?",
    "Should employers encourage staff to be healthy?",
    "Is health information on the internet more helpful or harmful?",
  ]),
  cue("cue-community", "A community event you took part in", ["what the event was", "where it took place", "what you did", "and explain how you felt about it"], [
    "Why are community events important for a neighbourhood?",
    "Do people feel less connected to their communities than in the past?",
    "Who should pay for local events: residents, businesses or the council?",
  ]),
];

const p1 = (id: string, topic: string, questions: string[]): Part1Set => ({ id, topic, questions });

export const PART1_SETS: Part1Set[] = [
  p1("p1-free-time", "Free time", ["What do you do in your free time?", "Do you prefer spending time alone or with other people? Why?", "How has your daily routine changed in recent years?"]),
  p1("p1-hometown", "Your hometown", ["Where is your hometown?", "What do you like most about it?", "Has it changed much since you were a child?"]),
  p1("p1-work-study", "Work or study", ["Do you work or are you a student?", "What do you enjoy about it?", "Would you like to change anything about it?"]),
  p1("p1-home", "Your home", ["Do you live in a house or a flat?", "Which room do you spend most time in?", "Would you like to live somewhere different in the future?"]),
  p1("p1-food", "Food", ["What kind of food do you enjoy?", "Do you cook often?", "Is there any food you disliked as a child but like now?"]),
  p1("p1-weather", "Weather", ["What is the weather usually like where you live?", "Which season do you like best?", "Does the weather affect your mood?"]),
  p1("p1-music", "Music", ["What kind of music do you listen to?", "When do you usually listen to music?", "Did you learn a musical instrument at school?"]),
  p1("p1-reading", "Reading", ["Do you enjoy reading?", "Do you prefer paper books or e-books?", "What did you like to read as a child?"]),
  p1("p1-transport", "Transport", ["How do you usually travel to work or school?", "Is public transport good where you live?", "Would you like to own a car?"]),
  p1("p1-friends", "Friends", ["How often do you see your friends?", "What do you usually do together?", "Is it easy to make new friends as an adult?"]),
  p1("p1-shopping", "Shopping", ["Do you enjoy shopping?", "Do you prefer shopping online or in shops?", "What was the last thing you bought?"]),
  p1("p1-sleep", "Sleep", ["How many hours do you usually sleep?", "Do you ever sleep during the day?", "What helps you sleep well?"]),
  p1("p1-phones", "Mobile phones", ["How often do you use your phone?", "What do you use it for most?", "Could you live without a phone for a week?"]),
  p1("p1-sport", "Sport and exercise", ["Do you do any sport?", "Did you play sports at school?", "Do you prefer watching or playing sport?"]),
  p1("p1-holidays", "Holidays", ["Where did you go on your last holiday?", "Do you prefer relaxing or active holidays?", "Do you usually plan holidays in advance?"]),
  p1("p1-mornings", "Mornings", ["Are you a morning person?", "What do you usually do first in the morning?", "Has your morning routine changed recently?"]),
  p1("p1-neighbours", "Neighbours", ["Do you know your neighbours well?", "How often do you talk to them?", "What makes a good neighbour?"]),
  p1("p1-photos", "Photographs", ["Do you like taking photos?", "What do you usually take photos of?", "Do you print photos or keep them on your phone?"]),
  p1("p1-cooking", "Cooking", ["Who does the cooking in your home?", "What dish can you cook best?", "Would you like to take a cooking class?"]),
  p1("p1-clothes", "Clothes", ["What kind of clothes do you usually wear?", "Do you wear different clothes at weekends?", "Do you care about fashion?"]),
  p1("p1-nature", "Nature", ["Do you spend much time outdoors?", "Is there a park near your home?", "Did you spend more time in nature as a child?"]),
  p1("p1-birthdays", "Birthdays", ["How do you usually celebrate your birthday?", "Which birthday do you remember best?", "Are birthdays important in your culture?"]),
  p1("p1-languages", "Languages", ["How many languages can you speak?", "Why are you learning English?", "What is the hardest part of learning a language?"]),
  p1("p1-films", "Films", ["How often do you watch films?", "What kind of films do you prefer?", "Do you prefer watching films alone or with others?"]),
  p1("p1-hobbies", "Hobbies", ["Do you have a hobby?", "How did you start it?", "Is there a hobby you would like to try?"]),
  p1("p1-internet", "The internet", ["How much time do you spend online each day?", "What websites do you use most?", "Do you think you spend too much time online?"]),
  p1("p1-gifts", "Gifts", ["Do you like receiving gifts?", "What was the best gift you have received?", "Do you find it easy to choose gifts for others?"]),
  p1("p1-noise", "Noise", ["Is the area where you live noisy or quiet?", "Does noise bother you when you work?", "Where do you go when you want quiet?"]),
  p1("p1-handwriting", "Writing by hand", ["Do you often write by hand?", "Is your handwriting easy to read?", "Do children still need to learn handwriting?"]),
  p1("p1-colours", "Colours", ["What is your favourite colour?", "Do you wear bright colours?", "Do colours affect how you feel?"]),
];

export function cueForDay(day: number): CueCard {
  return CUE_CARDS[day % CUE_CARDS.length];
}

export function part1ForDay(day: number): Part1Set {
  // Offset so a cue card does not always meet the same Part 1 topic.
  return PART1_SETS[(day * 7) % PART1_SETS.length];
}
