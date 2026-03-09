import 'dotenv/config';
import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { FormioCommunityEditionAPIv5Client, getBaseUrl } from '../server/formio-v5-client.js';

const baseUrl = getBaseUrl();

const client = new FormioCommunityEditionAPIv5Client({
  baseUrl,
  username: 'formio@localhost.com',
  password: 'formio',
});

async function promptForUserDetails(): Promise<{ userType: 'admin' | 'user'; email: string; password: string }> {
  const rl = createInterface({ input, output });
  try {
    const userTypeAnswer = (await rl.question('User type (`admin` or `user`): ')).trim().toLowerCase();
    if (userTypeAnswer !== 'admin' && userTypeAnswer !== 'user') {
      throw new Error('User type must be `admin` or `user`.');
    }

    const email = (await rl.question('Email: ')).trim();
    if (!email) {
      throw new Error('Email is required.');
    }

    const password = await rl.question('Password: ');
    if (!password) {
      throw new Error('Password is required.');
    }

    return { userType: userTypeAnswer, email, password };
  } finally {
    rl.close();
  }
}

await client.login();
console.log('Logged in as formio@localhost.com');

const { userType, email, password } = await promptForUserDetails();
const createResult =
  userType === 'admin'
    ? await client.createAdmin({ email, password })
    : await client.createUser({ email, password });

console.log(`Create ${userType} ${email}: ${createResult.status} ${createResult.ok ? 'OK' : createResult.body}`);

if (createResult.ok) {
  try {
    await FormioCommunityEditionAPIv5Client.loginWithCredentials(baseUrl, email, password);
    console.log(`Login ${email}: OK`);
  } catch (error) {
    console.error(`Login ${email}: FAILED`);
    console.error(error instanceof Error ? error.message : String(error));
  }
}
