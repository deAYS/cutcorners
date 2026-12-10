function dedupeByEmail(users) {
  const seen = new Map();
  for (const user of users) {
    if (!seen.has(user.email)) {
      seen.set(user.email, user);
    }
  }
  return [...seen.values()];
}

module.exports = { dedupeByEmail };
