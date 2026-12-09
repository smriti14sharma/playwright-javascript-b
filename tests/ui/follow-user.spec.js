import { test, expect } from '@playwright/test';

test('B6 - Follow another user using two browser contexts', async ({ request, browser }) => {
  const uniqueId = Date.now();

  const followerData = {
    user: {
      username: `qauser${uniqueId}follower`,
      email: `qauser${uniqueId}follower@example.com`,
      password: 'TestPassword123!'
    }
  };

  const registerResponse = await request.post(
    'https://api.realworld.show/api/users',
    { data: followerData }
  );
  expect(registerResponse.status()).toBe(201);

  const loginResponse = await request.post(
    'https://api.realworld.show/api/users/login',
    {
      data: {
        user: {
          email: followerData.user.email,
          password: followerData.user.password
        }
      }
    }
  );
  expect(loginResponse.status()).toBe(200);
  const followerToken = (await loginResponse.json()).user.token;
  expect(followerToken).toBeTruthy();

  const feedResponse = await request.get(
    'https://api.realworld.show/api/articles?limit=20',
    {
      headers: {
        Authorization: `Token ${followerToken}`
      }
    }
  );
  expect(feedResponse.status()).toBe(200);

  const feed = await feedResponse.json();
  const targetArticle = feed.articles.find(article =>
    article.author.username !== followerData.user.username
  );
  expect(targetArticle).toBeTruthy();

  const targetUsername = targetArticle.author.username;

  const followerContext = await browser.newContext({
    baseURL: 'https://demo.realworld.show'
  });
  const followerPage = await followerContext.newPage();
  await followerPage.addInitScript((authToken) => {
    localStorage.setItem('jwtToken', authToken);
  }, followerToken);

  const targetContext = await browser.newContext({
    baseURL: 'https://demo.realworld.show'
  });
  const targetPage = await targetContext.newPage();

  await targetPage.goto(`/profile/${targetUsername}`);
  await expect(
    targetPage.getByRole('heading', { name: targetUsername })
  ).toBeVisible();

  const profileResponse = await request.get(
    `https://api.realworld.show/api/profiles/${targetUsername}`,
    {
      headers: {
        Authorization: `Token ${followerToken}`
      }
    }
  );
  expect(profileResponse.status()).toBe(200);

  const initialProfile = await profileResponse.json();
  if (initialProfile.profile.following) {
    const unfollowResponse = await request.delete(
      `https://api.realworld.show/api/profiles/${targetUsername}/follow`,
      {
        headers: {
          Authorization: `Token ${followerToken}`
        }
      }
    );
    expect(unfollowResponse.status()).toBe(200);
  }

  await followerPage.goto(`/profile/${targetUsername}`);
  await expect(
    followerPage.getByRole('heading', { name: targetUsername })
  ).toBeVisible();

  const followButton = followerPage.getByRole('button', {
    name: new RegExp(`Follow ${targetUsername}`, 'i')
  });
  await expect(followButton).toBeVisible();
  await followButton.click();

  const unfollowButton = followerPage.getByRole('button', {
    name: new RegExp(`Unfollow ${targetUsername}`, 'i')
  });
  await expect(unfollowButton).toBeVisible();

  await expect.poll(async () => {
    const response = await request.get(
      `https://api.realworld.show/api/profiles/${targetUsername}`,
      {
        headers: {
          Authorization: `Token ${followerToken}`
        }
      }
    );
    expect(response.status()).toBe(200);
    return (await response.json()).profile.following;
  }).toBe(true);

  await unfollowButton.click();

  const resetFollowButton = followerPage.getByRole('button', {
    name: new RegExp(`Follow ${targetUsername}`, 'i')
  });
  await expect(resetFollowButton).toBeVisible();

  await expect.poll(async () => {
    const response = await request.get(
      `https://api.realworld.show/api/profiles/${targetUsername}`,
      {
        headers: {
          Authorization: `Token ${followerToken}`
        }
      }
    );
    expect(response.status()).toBe(200);
    return (await response.json()).profile.following;
  }).toBe(false);

  await followerContext.close();
  await targetContext.close();
});
