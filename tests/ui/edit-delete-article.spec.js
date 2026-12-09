
import { test, expect } from '@playwright/test';

test('B3 - Edit and delete an article through UI', async ({ request, page }) => {

  // Step 1: Generate unique test data
  const uniqueId = Date.now();

  const userData = {
    user: {
      username: `qauser${uniqueId}`,
      email: `qauser${uniqueId}@example.com`,
      password: 'TestPassword123!'
    }
  };

  // Step 2: Register a new user through API
  const registerResponse = await request.post(
    'https://api.realworld.show/api/users',
    {
      data: userData
    }
  );

  expect(registerResponse.status()).toBe(201);

  const registerBody = await registerResponse.json();
  const token = registerBody.user.token;

  expect(token).toBeTruthy();

  // Step 3: Create an article through API
  const articleData = {
    article: {
      title: `Playwright B3 Article ${uniqueId}`,
      description: 'Article created for B3 edit and delete testing',
      body: 'This article will be edited and deleted through the UI.',
      tagList: ['playwright', 'automation']
    }
  };

  const articleResponse = await request.post(
    'https://api.realworld.show/api/articles',
    {
      headers: {
        Authorization: `Token ${token}`
      },
      data: articleData
    }
  );

  expect(articleResponse.status()).toBe(201);

    const articleBody = await articleResponse.json();
  const articleSlug = articleBody.article.slug;

  expect(articleSlug).toBeTruthy();

  // Step 4: Authenticate the browser using the API token
  await page.addInitScript((authToken) => {
    localStorage.setItem('jwtToken', authToken);
  }, token);

  // Step 5: Open the article
  await page.goto(`/article/${articleSlug}`);

  // Step 6: Verify article title
  await expect(
    page.getByRole('heading', { name: articleData.article.title })
  ).toBeVisible();

    // Step 7: Verify Edit and Delete controls
  await expect(
    page.getByRole('link', { name: /Edit Article/ }).first()
  ).toBeVisible();

  await expect(
    page.getByRole('button', { name: /Delete Article/ }).first()
  ).toBeVisible();

    // Step 8: Open the article editor
  await page.getByRole('link', { name: /Edit Article/ }).first().click();

  // Step 9: Verify the editor is displayed
  await expect(
    page.getByPlaceholder('Article Title')
  ).toBeVisible();

    // Step 10: Prepare updated article data
  const updatedArticleData = {
    title: `Updated Playwright B3 Article ${uniqueId}`,
    description: 'Article updated through Playwright UI automation',
    body: 'This article was successfully edited using JavaScript and Playwright.'
  };

  // Step 11: Update article fields
  await page.getByPlaceholder('Article Title').fill(updatedArticleData.title);

  await page.getByPlaceholder("What's this article about?")
    .fill(updatedArticleData.description);

  await page.getByPlaceholder('Write your article (in markdown)')
    .fill(updatedArticleData.body);

  // Step 12: Save article changes
  await page.getByRole('button', { name: 'Publish Article' }).click();

    // Step 13: Verify updated article title in UI
  await expect(
    page.getByRole('heading', { name: updatedArticleData.title })
  ).toBeVisible();

  // Step 14: Get the updated article slug
  const updatedArticleSlug = page.url().split('/article/')[1];

  expect(updatedArticleSlug).toBeTruthy();

  // Step 15: Fetch updated article through API
  const updatedArticleResponse = await request.get(
    `https://api.realworld.show/api/articles/${updatedArticleSlug}`,
    {
      headers: {
        Authorization: `Token ${token}`
      }
    }
  );

  expect(updatedArticleResponse.status()).toBe(200);

  const updatedArticleBody = await updatedArticleResponse.json();

  // Step 16: Validate updated article details
  expect(updatedArticleBody.article.title).toBe(updatedArticleData.title);
  expect(updatedArticleBody.article.description).toBe(updatedArticleData.description);
  expect(updatedArticleBody.article.body).toBe(updatedArticleData.body);

    // Step 17: Delete the article through UI
  await page.getByRole('button', { name: /Delete Article/ }).first().click();

  // Step 18: Verify article is no longer displayed
  await expect(
    page.getByRole('heading', { name: updatedArticleData.title })
  ).not.toBeVisible();

    // Step 19: Verify article deletion through API
  const deletedArticleResponse = await request.get(
    `https://api.realworld.show/api/articles/${updatedArticleSlug}`,
    {
      headers: {
        Authorization: `Token ${token}`
      }
    }
  );

  expect(deletedArticleResponse.status()).toBe(404);

});

