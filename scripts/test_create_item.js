(async () => {
  try {
    const base = 'http://localhost:8000';
    const email = `testbot+${Date.now()}@example.com`;
    console.log('Signing up with', email);
    const signupRes = await fetch(base + '/api/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'password', displayName: 'Test Bot', privacySettings: {}, subscriptionTier: 'free' })
    });
    const signup = await signupRes.json();
    console.log('signup:', signup);
    if (!signup.token) throw new Error('No token from signup');
    const token = signup.token;
    const user = signup.user;

    const itemBody = { name: 'Automated Test Drill', category: 'Tools', description: 'Created by test script', image: '', available: true, quantity: 1, price: 15 };
    console.log('Creating item...');
    const addRes = await fetch(base + '/api/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
      body: JSON.stringify(itemBody)
    });
    const added = await addRes.json();
    console.log('add response:', added);

    console.log('Fetching items for ownerId=', user.id);
    const listRes = await fetch(base + `/api/items?ownerId=${user.id}`, { headers: { 'Authorization': 'Bearer ' + token } });
    const list = await listRes.json();
    console.log('list:', list);
  } catch (err) {
    console.error('Test script error:', err);
    process.exit(1);
  }
})();
