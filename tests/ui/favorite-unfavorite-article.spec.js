import { test, expect } from '@playwright/test';

test('B5 - Favorite and unfavorite an article through UI', async ({ request, browser }) => {
  const uniqueId = Date.now();

  const secondUserData = {
    user: {
      username: `qauser${uniqueId}second`,
      email: `qauser${uniqueId}second@example.com`,
      password: 'TestPassword123!'
    }
  };

  const registerResponse = await request.post(
    'https://api.realworld.show/api/users',
    {
      data: secondUserData
    }
  );
  expect(registerResponse.status()).toBe(201);

  const token = (await registerResponse.json()).user.token;
  expect(token).toBeTruthy();

  const feedResponse = await request.get(
    'https://api.realworld.show/api/articles?limit=10',
    {
      headers: {
        Authorization: `Token ${token}`
      }
    }
  );
  expect(feedResponse.status()).toBe(200);

  const feed = await feedResponse.json();
  const article = feed.articles.find(item =>
    item.author.username !== secondUserData.user.username &&
    item.favorited === false
  );
  expect(article).toBeTruthy();

  const articleSlug = article.slug;

  const secondContext = await browser.newContext({
    baseURL: 'https://demo.realworld.show'
  });
  const secondPage = await secondContext.newPage();

  await secondPage.addInitScript((authToken) => {
    localStorage.setItem('jwtToken', authToken);
  }, token);

  await secondPage.goto(`/article/${articleSlug}`);

  await expect(
    secondPage.getByRole('heading', { name: article.title })
  ).toBeVisible();

  const getArticle = async () => {
    const response = await request.get(
      `https://api.realworld.show/api/articles/${articleSlug}`,
      {
        headers: {
          Authorization: `Token ${token}`
        }
      }
    );
    expect(response.status()).toBe(200);
    return (await response.json()).article;
  };

  const initialArticle = await getArticle();
  const initialCount = initialArticle.favoritesCount;
  expect(initialArticle.favorited).toBe(false);

  const favoriteButton =
    secondPage.getByRole('button', { name: /Favorite Article/i }).first();
  await expect(favoriteButton).toBeVisible();
  await favoriteButton.click();

  const unfavoriteButton =
    secondPage.getByRole('button', { name: /Unfavorite Article/i }).first();
  await expect(unfavoriteButton).toBeVisible();
  await expect(unfavoriteButton).toContainText(String(initialCount + 1));

  await expect.poll(async () => {
    const updatedArticle = await getArticle();
    return updatedArticle.favorited;
  }).toBe(true);

  await expect.poll(async () => {
    const updatedArticle = await getArticle();
    return updatedArticle.favoritesCount;
  }).toBe(initialCount + 1);

  await unfavoriteButton.click();

  const resetFavoriteButton =
    secondPage.getByRole('button', { name: /Favorite Article/i }).first();
  await expect(resetFavoriteButton).toBeVisible();
  await expect(resetFavoriteButton).toContainText(String(initialCount));

  await expect.poll(async () => {
    const updatedArticle = await getArticle();
    return updatedArticle.favorited;
  }).toBe(false);

  await expect.poll(async () => {
    const updatedArticle = await getArticle();
    return updatedArticle.favoritesCount;
  }).toBe(initialCount);

  await secondContext.close();
});
