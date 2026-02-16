const puppeteer = require('puppeteer');

const CONFIG = {
  email: 'email@gmail.com',
  password: 'password',
  
  targetUrl: 'https://www.linkedin.com/company/oqsha/',
  isCompanyPage: true,
  
  maxPostsToLike: 50, 
  minDelay: 2000, 
  maxDelay: 5000, 
  
  headless: false, 
  slowMo: 100,
};

function randomDelay(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function likeLinkedInPosts() {
  
  try {
    console.log('Starting automation...');
    
    const browser = await puppeteer.connect({
      browserURL: 'http://localhost:9222'
    });
    
    const pages = await browser.pages();
    const page = pages[0] || await browser.newPage();
    
    console.log('Connected to browser');
    await page.setViewport({
      width: 1920,
      height: 1080
    });
    
    const currentUrl = page.url();
    console.log(`Current page: ${currentUrl}`);
    
    if (currentUrl.includes('/login') || currentUrl.includes('/checkpoint')) {
      console.log('Not logged in! Please log in to LinkedIn in the browser first.');
      console.log('Waiting 30 seconds for you to log in...');
      await sleep(30000);
    }
    
    console.log(`Navigating to target: ${CONFIG.targetUrl}`);
    
    let postsUrl;
    if (CONFIG.isCompanyPage) {
      postsUrl = CONFIG.targetUrl + 'posts/';
    } else {
      postsUrl = CONFIG.targetUrl + 'recent-activity/all/';
    }
    
    await page.goto(postsUrl, { waitUntil: 'networkidle2', timeout: 30000 });
    console.log('Page loaded');
  
    await sleep(3000);
    
    console.log('Scrolling to load posts...');
    
    let previousPostCount = 0;
    let scrollAttempts = 0;
    const maxScrollAttempts = 30; 
    
    while (scrollAttempts < maxScrollAttempts) {
      await page.evaluate(() => {
        window.scrollTo(0, document.body.scrollHeight);
      });
      
      await sleep(randomDelay(2000, 3000)); 
      
      const currentPostCount = await page.evaluate(() => {
        let posts = document.querySelectorAll('.scaffold-finite-scroll__content > div');
        
        posts = Array.from(posts).filter(post => {
          return post.querySelector('button[aria-label*="React"]') || 
                 post.querySelector('button[aria-label*="Like"]') ||
                 post.querySelector('button.reactions-react-button');
        });
        
        return posts.length;
      });
      
      console.log(`   Scroll ${scrollAttempts + 1}: Found ${currentPostCount} posts`);
      
      if (currentPostCount >= 50) {
        console.log('Loaded 50+ posts, stopping scroll');
        break;
      }
      
      if (currentPostCount === previousPostCount) {
        console.log('No new posts loaded, trying again...');
        scrollAttempts++;
        if (scrollAttempts >= 3 && currentPostCount === previousPostCount) {
          console.log('No more posts available');
          break;
        }
      } else {
        previousPostCount = currentPostCount;
        scrollAttempts = 0; 
      }
      
      scrollAttempts++;
    }
    
    console.log(`Finished scrolling. Total scrolls: ${scrollAttempts}`);
    console.log('Waiting for posts to load...');
    
    try {
      await page.waitForSelector('div.feed-shared-update-v2, li.profile-creator-shared-feed-update__container, div[data-urn]', {
        timeout: 10000
      });
      console.log('Posts container found');
    } catch (error) {
      console.log('Could not find posts with standard selectors, trying alternatives...');
    }
    
    await sleep(2000);
    
    console.log('🔍 Debugging: Checking available selectors...');
    const selectorDebug = await page.evaluate(() => {
      return {
        'div.feed-shared-update-v2': document.querySelectorAll('div.feed-shared-update-v2').length,
        'li.profile-creator-shared-feed-update__container': document.querySelectorAll('li.profile-creator-shared-feed-update__container').length,
        'div[data-urn]': document.querySelectorAll('div[data-urn]').length,
        'article': document.querySelectorAll('article').length,
        '.scaffold-finite-scroll__content > div': document.querySelectorAll('.scaffold-finite-scroll__content > div').length,
      };
    });
    
    console.log('📊 Selector counts:', selectorDebug);
    
    console.log('🔍 Finding posts and like buttons...');
    
    const postsData = await page.evaluate(() => {
      let postElements = Array.from(document.querySelectorAll('.scaffold-finite-scroll__content > div'));
      
      postElements = postElements.filter(post => {
        return post.querySelector('button[aria-label*="React"]') || 
               post.querySelector('button[aria-label*="Like"]') ||
               post.querySelector('button.reactions-react-button');
      });
      
      console.log(`Found ${postElements.length} post elements`);
      
      return postElements.map((post, index) => {
        let likeButton = post.querySelector('button[aria-label*="React"]');
        if (!likeButton) {
          likeButton = post.querySelector('button[aria-label*="Like"]');
        }
        if (!likeButton) {
          likeButton = post.querySelector('button.reactions-react-button');
        }
        if (!likeButton) {
          likeButton = post.querySelector('button[aria-label^="React"]');
        }
        if (!likeButton) {
          likeButton = post.querySelector('button.react-button__trigger');
        }
        if (!likeButton) {
          likeButton = post.querySelector('button[data-control-name*="like"]');
        }
        
        if (!likeButton) {
          console.log(`Post ${index}: No like button found`);
          return null;
        }
        
        const ariaPressed = likeButton.getAttribute('aria-pressed') === 'true';
        const hasLikedClass = likeButton.classList.contains('react-button__trigger--liked') || 
                             likeButton.classList.contains('artdeco-button--selected') ||
                             likeButton.classList.contains('reactions-react-button--active');
        const hasLikedIcon = post.querySelector('.react-button__trigger--liked') !== null;
        
        const isLiked = ariaPressed || hasLikedClass || hasLikedIcon;
        
        console.log(`Post ${index}: isLiked=${isLiked}, ariaPressed=${ariaPressed}`);
        
        return {
          index,
          isLiked,
        };
      }).filter(post => post !== null);
    });
    
    console.log(`Found ${postsData.length} posts with like buttons`);
    
    const unlikedPosts = postsData.filter(post => !post.isLiked);
    console.log(`Found ${unlikedPosts.length} unliked posts`);
    
    let likedCount = 0;
    let skippedCount = postsData.length - unlikedPosts.length;
    
    const postsToProcess = unlikedPosts.slice(0, CONFIG.maxPostsToLike);
    
    for (const postData of postsToProcess) {
      try {
        console.log(`\n Processing post ${postData.index + 1}...`);
        
        await page.evaluate((index) => {
          const posts = document.querySelectorAll('.scaffold-finite-scroll__content > div');
          
          if (posts[index]) {
            posts[index].scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, postData.index);
        
        await sleep(randomDelay(1000, 1500));
        
        const clicked = await page.evaluate((index) => {
          const posts = document.querySelectorAll('.scaffold-finite-scroll__content > div');
          const post = posts[index];
          
          if (!post) {
            console.log('Post not found at index', index);
            return false;
          }
          
          let likeButton = post.querySelector('button[aria-label*="React"]');
          if (!likeButton) 
            likeButton = post.querySelector('button[aria-label*="Like"]');
          
          if (!likeButton) 
            likeButton = post.querySelector('button.reactions-react-button');
          
          if (!likeButton) 
            likeButton = post.querySelector('button[aria-label^="React"]');
          
          if (!likeButton) 
            likeButton = post.querySelector('button.react-button__trigger');
          
          if (!likeButton) 
            likeButton = post.querySelector('button[data-control-name*="like"]');
          
          
          if (likeButton && likeButton.getAttribute('aria-pressed') !== 'true') {
            console.log('Clicking like button for post', index);
            likeButton.click();
            return true;
          }
          
          console.log('Like button not found or already liked for post', index);
          return false;
        }, postData.index);
        
        if (clicked) {
          likedCount++;
          console.log(`❤️  Post ${postData.index + 1}: Liked successfully (${likedCount}/${postsToProcess.length})`);
        } else {
          console.log(`⚠️  Post ${postData.index + 1}: Could not find like button or already liked`);
        }
        
        await sleep(randomDelay(CONFIG.minDelay, CONFIG.maxDelay));
        
      } catch (error) {
        console.error(`Error liking post ${postData.index + 1}:`, error.message);
      }
    }
    
    console.log('\nSummary:');
    console.log(`   Posts liked: ${likedCount}`);
    console.log(`   Posts skipped (already liked): ${skippedCount}`);
    console.log(`   Total posts found: ${postsData.length}`);
    
    await sleep(3000);
    
    console.log('\n Script completed successfully');
    
  } catch (error) {
    console.error('Fatal error:', error);
    console.error('Stack trace:', error.stack);
    throw error;
  }
}

likeLinkedInPosts()
  .then(() => {
    console.log('All done!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Script failed:', error);
    process.exit(1);
  });