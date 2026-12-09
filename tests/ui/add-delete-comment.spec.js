import { test, expect } from '@playwright/test';

test('B4 - Add and delete a comment through UI', async ({ request, page }) => {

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
      title: `Playwright B4 Article ${uniqueId}`,
      description: 'Article created for B4 comment testing',
      body: 'This article is used to test adding and deleting comments.',
      tagList: ['playwright', 'comments']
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

  // Step 6: Verify the article is displayed
  await expect(
    page.getByRole('heading', { name: articleData.article.title })
  ).toBeVisible();

  // Step 7: Verify the comment textbox is displayed
  await expect(
    page.getByPlaceholder('Write a comment...')
  ).toBeVisible();

    // Step 8: Prepare comment data
  const commentText = `Playwright B4 comment ${uniqueId}`;

  // Step 9: Enter the comment
  await page.getByPlaceholder('Write a comment...')
    .fill(commentText);

  // Step 10: Submit the comment
  await page.getByRole('button', { name: 'Post Comment' }).click();

  // Step 11: Verify the comment is displayed
  await expect(
    page.getByText(commentText, { exact: true })
  ).toBeVisible();

    // Step 12: Locate the comment card
  const commentCard = page.locator('app-article-comment')
    .filter({ hasText: commentText });

  await expect(commentCard).toHaveCount(1);

  // Step 13: Delete the comment
  await commentCard.locator('.mod-options').click();

  // Step 14: Verify the comment is deleted
  await expect(
    page.getByText(commentText, { exact: true })
  ).not.toBeVisible();

    // Step 15: Fetch article comments through API
  const commentsResponse = await request.get(
    `https://api.realworld.show/api/articles/${articleSlug}/comments`,
    {
      headers: {
        Authorization: `Token ${token}`
      }
    }
  );

  expect(commentsResponse.status()).toBe(200);

  const commentsBody = await commentsResponse.json();

  // Step 16: Verify deleted comment is absent
  const deletedComment = commentsBody.comments.find(
    comment => comment.body === commentText
  );

  expect(deletedComment).toBeUndefined();

});
