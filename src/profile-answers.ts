import profile from './data/profile.json';

type Topic = keyof typeof profile;
type Entry = {
  title: string;
  aliases: string[];
  summary: string;
  detail: string;
  stack?: string;
  links: Record<string, string>;
};
export type Reply = {
  text: string;
  topics: Topic[];
  links: Record<string, string>;
  localOnly?: boolean;
};

const entries = Object.entries(profile) as [Topic, Entry][];
const commands = new Map<string, Topic>([
  ['whoami', 'intro'], ['about', 'intro'], ['projects', 'projects'], ['apps', 'apps'],
  ['skills', 'skills'], ['experience', 'experience'], ['awards', 'awards'],
  ['education', 'education'], ['references', 'recommendations'], ['links', 'links'],
]);
const entities = new Set<Topic>([
  'tata', 'chempass', 'gssoc', 'gdg', 'ios', 'nucleus', 'intellimock', 'contxt',
  'stockup', 'biodex', 'muro', 'cipher', 'hivekey', 'particle', 'site',
]);
const privateQuestion = /\b(personal (life|details|information|email|number)|private|phone number|mobile number|contact number|whatsapp|address|where (does he|do you|does prateek) live|residence|birthday|birth date|born|age|how old|family|parents?|mother|father|partner|dating|girlfriend|boyfriend|religion|caste|salary|stipend|grades?|gpa|cgpa|marks|passwords?|secrets?|api keys?|student id|registration number)\b/;
const helpText = 'Ask a question or use a command.\n/whoami  /projects  /apps  /skills\n/experience  /education  /awards\n/references  /links  /clear\nTry “Compare Muro and Cipher” or ask about a project, then “What stack did he use?”';
function message(text: string, localOnly = true): Reply {
  return {text, topics: [], links: {}, localOnly};
}
function normalize(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9+]+/g, ' ').trim();
}

function matchingTopics(query: string): Topic[] {
  const words = ' ' + query + ' ';
  const ranked = entries.map(([id, entry]) => {
    const matches = entry.aliases.filter(alias => words.includes(' ' + normalize(alias) + ' '));
    const score = matches.reduce((sum, term) => sum + (term.includes(' ') ? 4 : 1), 0);
    return {id, score};
  }).filter(item => item.score > 0).sort((a, b) => b.score - a.score);
  const named = ranked.filter(item => entities.has(item.id));
  if (named.length) return named.slice(0, 2).map(item => item.id);
  return ranked.filter(item => item.id !== 'intro' || query === 'about').slice(0, 1).map(item => item.id);
}

export function answerQuestion(question: string, previous: Topic[]): Reply {
  const query = normalize(question);
  if (privateQuestion.test(query)) {
    return message('I only cover Prateek’s professional work. You can ask about projects, technical skills, education or experience.');
  }
  if (/^(help|commands|man)$/.test(query) || question === '?') return message(helpText);
  if (/^(hi|hey|hello|hey there|hi there|namaste|hello prateek)$/.test(query)) {
    return message('Hi! I can walk you through Prateek’s work. Try “What did he build at Tata Motors?” or type /projects.');
  }
  if (/^(thanks|thank you|cool|great)$/.test(query)) return message('You’re welcome. What else would you like to explore?');

  const command = commands.get(query);
  const namedCipher = /\b(cipher|qr code|qr scanner)\b/.test(query);
  const aboutCipher = namedCipher || (previous.length === 1 && previous[0] === 'cipher' &&
    /\b(it|this|that|its|what about|how about)\b/.test(query));
  if (aboutCipher && !/\b(muro|hivekey|hive key|compare|versus|vs)\b/.test(query)) {
    const platform = /\b(ios|iphone|ipad|android|apk|install|download|app store|play store|platforms?)\b/.test(query);
    const storage = /\b(cloud|sync|syncs|syncing|data storage)\b/.test(query);
    if (platform || storage) {
      const text = [platform && profile.cipher.platform, storage && profile.cipher.storage].filter(Boolean).join(' ');
      return {text, topics:['cipher'], links:profile.cipher.links, localOnly:true};
    }
  }
  const stack = /\b(stack|tools?|technology|technologies|frameworks?|languages?|built with|made with|used|did he use|tech)\b/.test(query);
  const more = /\b(more|expand|details?|elaborate|impact|results?|metrics?|accuracy|precision|deep dive|challenges?|responsibilities|performance)\b/.test(query);
  const followUp = /\b(it|there|that|those|these|this|them|both|its|which one|repo|source|link|demo|when|why|what else|another example|show me|tell me more)\b/.test(query);
  let topics: Topic[] = command ? [command] : matchingTopics(query);
  if (!command && previous.length && !topics.some(id => entities.has(id)) &&
      (stack || more || followUp) && (!topics.length || ['skills','languages','links','projects','experience'].includes(topics[0]))) {
    topics = previous;
  }
  if (!topics.length && /\b(who is prateek|who are you|tell me about yourself|tell me about prateek|introduce yourself|introduction|background|bio|overview|what does he do|what do you do|who is he)\b/.test(query)) {
    topics = ['intro'];
  }
  if (!topics.length) return message('I couldn’t find that in the professional profile. Try a project name, /experience, /skills or /help.', false);
  const links: Record<string, string> = {};
  const responses = topics.map(id => {
    const entry: Entry = profile[id];
    for (const [label, url] of Object.entries(entry.links)) {
      if (!Object.values(links).includes(url)) links[topics.length > 1 ? entry.title + ' · ' + label : label] = url;
    }
    if (stack && entry.stack) return entry.title + ' — ' + entry.stack;
    if (more && topics.length === 1) return previous.includes(id) ? entry.detail : entry.summary + ' ' + entry.detail;
    return entry.summary;
  });
  return {text: responses.join('\n\n'), topics, links, localOnly: question.startsWith('/') || query === 'whoami'};
}
