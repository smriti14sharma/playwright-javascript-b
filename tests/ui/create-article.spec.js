import { test, expect } from '@playwright/test';

test('B2 - Create article through UI and verify through API', async ({ request, page }) => {
  const uniqueId = Date.now();

  const userData = {
    user: {
      username: `qauser${uniqueId}`,
      email: `qauser${uniqueId}@example.com`,
      password: 'TestPassword123!'
    }
  };

// Step 1: Register user through API
const registerResponse = await request.post(
  'https://api.realworld.show/api/users',
  {
    data: userData
  }
);

expect(registerResponse.status()).toBe(201);

const registerBody = await registerResponse.json();

// Step 2: Extract authentication token
const token = registerBody.user.token;

expect(token).toBeTruthy();

// Step 3: Authenticate browser using API token
await page.addInitScript((authToken) => {
  localStorage.setItem('jwtToken', authToken);
}, token);

// Step 4: Open the article editor
await page.goto('/editor');

// Step 5: Verify the editor page is displayed
await expect(
  page.getByPlaceholder('Article Title')
).toBeVisible();

// Step 6: Prepare article data
const articleData = {
  title: `Playwright UI Article ${uniqueId}`,
  description: 'Article created through Playwright UI automation',
  body: 'This article verifies UI and API integration using JavaScript and Playwright.',
  tag: 'playwright'
};

// Step 7: Fill article details
await page.getByPlaceholder('Article Title').fill(articleData.title);

await page.getByPlaceholder("What's this article about?")
  .fill(articleData.description);

await page.getByPlaceholder('Write your article (in markdown)')
  .fill(articleData.body);

await page.getByPlaceholder('Enter tags').fill(articleData.tag);
await page.getByPlaceholder('Enter tags').press('Enter');

// Step 8: Publish article
await page.getByRole('button', { name: 'Publish Article' }).click();

// Step 9: Verify article title is displayed
await expect(
  page.getByRole('heading', { name: articleData.title })
).toBeVisible();

// Step 10: Extract article slug from URL
const articleUrl = page.url();
const articleSlug = articleUrl.split('/article/')[1];

expect(articleSlug).toBeTruthy();

console.log('Created Article Slug:', articleSlug);

// Step 11: Fetch article details through API
const articleResponse = await request.get(
  `https://api.realworld.show/api/articles/${articleSlug}`,
  {
    headers: {
      Authorization: `Token ${token}`
    }
  }
);

// Step 12: Validate API response
expect(articleResponse.status()).toBe(200);

const articleBody = await articleResponse.json();

// Step 13: Verify article details
expect(articleBody.article.title).toBe(articleData.title);
expect(articleBody.article.description).toBe(articleData.description);
expect(articleBody.article.body).toBe(articleData.body);
expect(articleBody.article.author.username).toBe(userData.user.username);

console.log('B2 API verification successful');
});