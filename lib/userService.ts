import bcrypt from "bcryptjs";

export type UserRecord = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  image?: string;
  failedAttempts: number;
  lockedUntil: Date | null;
};

const users = new Map<string, UserRecord>();

const MAX_ATTEMPTS = 3;         
const LOCK_MINUTES = 5;        

export async function findUserByEmail(email: string) {
  return users.get(email.toLowerCase()) ?? null;
}

export async function createUser(data: {
  name: string;
  email: string;
  password: string;
}) {
  const email = data.email.toLowerCase();
  if (users.has(email)) throw new Error("User already exists");

  const passwordHash = await bcrypt.hash(data.password, 10);

  const user: UserRecord = {
    id: crypto.randomUUID(),
    name: data.name,
    email,
    passwordHash,
    image: undefined,
    failedAttempts: 0,
    lockedUntil: null,
  };

  users.set(email, user);
  return user;
}

export function isAccountLocked(user: UserRecord) {
  if (!user.lockedUntil) return false;
  return user.lockedUntil > new Date();
}

export async function registerFailedLogin(email: string) {
  const user = await findUserByEmail(email);
  if (!user) return;

  user.failedAttempts += 1;

  if (user.failedAttempts >= MAX_ATTEMPTS) {
    const lockedUntil = new Date();
    lockedUntil.setMinutes(lockedUntil.getMinutes() + LOCK_MINUTES);
    user.lockedUntil = lockedUntil;
  }

  users.set(email.toLowerCase(), user);
}

export async function resetLoginAttempts(email: string) {
  const user = await findUserByEmail(email);
  if (!user) return;
  user.failedAttempts = 0;
  user.lockedUntil = null;
  users.set(email.toLowerCase(), user);
}
