export function getSeedOptions(env: NodeJS.ProcessEnv) {
  const demoUsers = env.SEED_DEMO_USERS === 'true';
  return { demoUsers };
}
