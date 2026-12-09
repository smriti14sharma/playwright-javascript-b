
import { test, expect } from '@playwright/test';

test('B1 - Register user and create article through API', async ({ request, page }) => {
  const uniqueId = Date.now();

  // Step 1: Prepare unique user data
  const userData = {
    user: {
      username: `qauser${uniqueId}`,
      email: `qauser${uniqueId}@example.com`,
      password: 'TestPassword123!'
    }
  };

  // Step 2: Register user
  const registerResponse = await request.post(
    'https://api.realworld.show/api/users',
    {
      data: userData
    }
  );

  expect(registerResponse.status()).toBe(201);

  const registerBody = await registerResponse.json();

  // Step 3: Extract authentication token
  const token = registerBody.user.token;

  expect(token).toBeTruthy();

  // Step 4: Prepare article data
  const articleData = {
    article: {
      title: `Playwright API Article ${uniqueId}`,
      description: 'Article created through Playwright API automation',
      body: 'Testing article creation using JavaScript and Playwright.',
      tagList: ['playwright', 'automation']
    }
  };

  // Step 5: Create article using JWT authentication
  const articleResponse = await request.post(
    'https://api.realworld.show/api/articles',
    {
      headers: {
        Authorization: `Token ${token}`
      },
      data: articleData
    }
  );

  const articleBody = await articleResponse.json();

  // Step 6: Validate article creation
  expect(articleResponse.status()).toBe(201);
  expect(articleBody.article.title).toBe(articleData.article.title);
  expect(articleBody.article.author.username).toBe(userData.user.username);

  // Step 7: Extract article slug
  const articleSlug = articleBody.article.slug;

  expect(articleSlug).toBeTruthy();

  // Step 8: Authenticate the browser using the API token
  await page.addInitScript((authToken) => {
    localStorage.setItem('jwtToken', authToken);
  }, token);

  // Step 9: Open the article in the UI
  await page.goto(`/article/${articleSlug}`);

  // Step 10: Verify the article is visible
  await expect(
    page.getByRole('heading', {
      name: articleData.article.title
    })
  ).toBeVisible();
});
