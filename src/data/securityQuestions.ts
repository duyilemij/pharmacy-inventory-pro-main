import { MOCK_USERS } from "./users";

export const SECURITY_QUESTIONS = [
  "What is the name of the street you grew up on?",
  "What is the name of your first pet?",
  "What was the name of your primary school?",
  "What is your mother's maiden name?",
  "What was the make of your first car?",
  "What city were you born in?",
  "What is the middle name of your oldest sibling?",
  "What was the name of your childhood best friend?",
  "What is the name of the hospital where you were born?",
  "What was your childhood nickname?",
];

export interface SecurityEntry {
  question1: string;
  answer1: string; // lowercase trimmed
  question2: string;
  answer2: string; // lowercase trimmed
}

// Browser fallback store (keyed by userId)
const securityStore: Record<string, SecurityEntry> = {};

// Pre-populate mock data for testing
function initMockSecurity() {
  const adminUser = MOCK_USERS.find(u => u.email === "admin@pharmacare.com");
  const aliceUser = MOCK_USERS.find(u => u.email === "alice@pharmacare.com");
  const brianUser = MOCK_USERS.find(u => u.email === "brian@pharmacare.com");

  if (adminUser) {
    securityStore[adminUser.id] = {
      question1: "What is the name of your first pet?",
      answer1: "rex",
      question2: "What city were you born in?",
      answer2: "lagos",
    };
  }
  if (aliceUser) {
    securityStore[aliceUser.id] = {
      question1: "What was the name of your primary school?",
      answer1: "greenfield",
      question2: "What is your mother's maiden name?",
      answer2: "okafor",
    };
  }
  if (brianUser) {
    securityStore[brianUser.id] = {
      question1: "What is the name of the street you grew up on?",
      answer1: "broad street",
      question2: "What was your childhood nickname?",
      answer2: "bri",
    };
  }
}

initMockSecurity();

// --- Browser fallback API ---

export function setupSecurityQuestions(
  userId: string,
  data: { question1: string; answer1: string; question2: string; answer2: string }
) {
  securityStore[userId] = {
    question1: data.question1,
    answer1: data.answer1.trim().toLowerCase(),
    question2: data.question2,
    answer2: data.answer2.trim().toLowerCase(),
  };
}

export function getSecurityQuestions(email: string): { question1: string; question2: string } | null {
  const user = MOCK_USERS.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user) return null;
  const entry = securityStore[user.id];
  if (!entry) return null;
  return { question1: entry.question1, question2: entry.question2 };
}

export function verifySecurityAnswers(
  email: string,
  answers: { answer1: string; answer2: string }
): { success: boolean; userId?: string; reason?: string } {
  const user = MOCK_USERS.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user) return { success: false, reason: "User not found" };
  const entry = securityStore[user.id];
  if (!entry) return { success: false, reason: "No security questions set" };

  const a1 = answers.answer1.trim().toLowerCase();
  const a2 = answers.answer2.trim().toLowerCase();

  if (a1 === entry.answer1 && a2 === entry.answer2) {
    return { success: true, userId: user.id };
  }
  return { success: false, reason: "Incorrect answers" };
}

export function findUserByName(name: string): { id: string; name: string; maskedEmail: string } | null {
  const lower = name.trim().toLowerCase();
  const user = MOCK_USERS.find(u => u.name.toLowerCase().includes(lower));
  if (!user) return null;
  const [local, domain] = user.email.split("@");
  const masked = local.slice(0, 2) + "***@" + domain;
  return { id: user.id, name: user.name, maskedEmail: masked };
}

export function getFullEmail(userId: string): string | null {
  const user = MOCK_USERS.find(u => u.id === userId);
  return user?.email ?? null;
}

export function hasSecurityQuestions(userId: string): boolean {
  return !!securityStore[userId];
}

export { securityStore };
