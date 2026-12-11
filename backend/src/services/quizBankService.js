const QUIZ_BANKS = {
  react: [
    {
      question: 'Why does React require a unique, stable `key` prop when rendering lists?',
      options: [
        'It automatically memoizes every child component',
        'It helps React reconcile which items changed, moved, or were removed efficiently',
        'It prevents props from being passed down to children',
        'It enables CSS modules inside JSX',
      ],
      correctIndex: 1,
      explanation: 'Stable keys let React match list elements across renders instead of recreating DOM nodes.',
    },
    {
      question: 'When should you return a cleanup function from `useEffect`?',
      options: [
        'Every time you compute derived state from props',
        'When subscribing to event listeners, timers, or WebSockets to avoid leaks',
        'Only inside class components',
        'To trigger an immediate re-render after mount',
      ],
      correctIndex: 1,
      explanation: 'Cleanup functions run before the effect re-runs and on unmount to tear down subscriptions or timers.',
    },
    {
      question: 'What is the main benefit of lifting state up to a shared parent component?',
      options: [
        'Multiple sibling components stay synchronized from a single source of truth',
        'It bypasses React state batching',
        'It converts uncontrolled inputs into global variables',
        'It removes the need for event handlers',
      ],
      correctIndex: 0,
      explanation: 'Sharing state in the closest common ancestor keeps sibling UI consistent.',
    },
    {
      question: 'In React Query, what does invalidating a query key accomplish after a mutation?',
      options: [
        'Deletes the browser localStorage cache',
        'Marks cached data as stale and triggers a background refetch for active queries',
        'Restarts the Vite dev server',
        'Disables retry logic for failed API calls',
      ],
      correctIndex: 1,
      explanation: 'Query invalidation automatically refreshes stale views after a write succeeds.',
    },
    {
      question: 'Which approach best prevents stale closures when updating state based on its previous value?',
      options: [
        'Mutate the state variable directly',
        'Use the functional updater form: `setCount(prev => prev + 1)`',
        'Wrap `setState` in `setTimeout`',
        'Store everything in `document.title`',
      ],
      correctIndex: 1,
      explanation: 'Functional state updates always receive the latest queued state value.',
    },
  ],
  javascript: [
    {
      question: 'What is the output order of `console.log("A")`, `Promise.resolve().then(() => console.log("B"))`, `setTimeout(() => console.log("C"), 0)`?',
      options: ['A, C, B', 'A, B, C', 'B, A, C', 'C, B, A'],
      correctIndex: 1,
      explanation: 'Synchronous code runs first (A), then microtasks (Promise -> B), then macrotasks (setTimeout -> C).',
    },
    {
      question: 'What does `Array.prototype.reduce` return?',
      options: [
        'Always a new array of the same length',
        'A single accumulated value produced by running the reducer across every element',
        'A boolean indicating whether every item matched',
        'The index of the first matching element',
      ],
      correctIndex: 1,
      explanation: 'reduce folds an array down to any single value (number, object, array, etc.).',
    },
    {
      question: 'How does `const` behave when assigned an object in JavaScript?',
      options: [
        'The object becomes deeply immutable',
        'The variable binding cannot be reassigned, though object properties can still be mutated',
        'Properties can only be read inside strict mode',
        'It copies the object by value on every access',
      ],
      correctIndex: 1,
      explanation: '`const` locks the binding reference, not the internal properties of an object.',
    },
    {
      question: 'Which operator safely accesses a nested property without throwing if an intermediate value is null or undefined?',
      options: ['??', '?.', '&&=', '...'],
      correctIndex: 1,
      explanation: 'Optional chaining (`?.`) short-circuits and returns `undefined` instead of throwing a TypeError.',
    },
    {
      question: 'Why is `Promise.allSettled` useful compared to `Promise.all`?',
      options: [
        'It cancels slower promises automatically',
        'It waits for all promises to finish regardless of rejections and reports each outcome',
        'It runs promises sequentially one by one',
        'It converts synchronous functions into async ones',
      ],
      correctIndex: 1,
      explanation: '`Promise.allSettled` never short-circuits on a single failure.',
    },
  ],
  backend: [
    {
      question: 'Which HTTP status code is most appropriate when a client submits invalid input payload fields?',
      options: ['200 OK', '400 Bad Request', '404 Not Found', '503 Service Unavailable'],
      correctIndex: 1,
      explanation: '400 Bad Request signals validation or malformed client input errors.',
    },
    {
      question: 'Why should passwords always be hashed with a per-user salt (e.g., bcrypt) before storing?',
      options: [
        'To make passwords recoverable by support staff',
        'To protect stored credentials against rainbow-table and brute-force attacks even if the DB leaks',
        'To compress the database size',
        'To allow JWT tokens to expire faster',
      ],
      correctIndex: 1,
      explanation: 'Slow salted hashing ensures identical passwords produce different hashes and resists cracking.',
    },
    {
      question: 'What does an idempotency key prevent in wallet or payment APIs?',
      options: [
        'Cross-site scripting',
        'Duplicate charges or double credit awards from retried requests',
        'Slow DNS lookups',
        'Missing CORS headers',
      ],
      correctIndex: 1,
      explanation: 'Unique idempotency keys ensure a repeated request only applies the ledger change once.',
    },
    {
      question: 'In MongoDB/Mongoose, when is `.lean()` recommended on read queries?',
      options: [
        'When you need `.save()` hooks on the returned documents',
        'When you only need plain JSON objects for faster read performance and lower memory overhead',
        'Only during schema migrations',
        'When writing binary files to disk',
      ],
      correctIndex: 1,
      explanation: '`.lean()` skips Mongoose document hydration for read-only responses.',
    },
    {
      question: 'What is the purpose of storing JWTs in `HttpOnly` cookies instead of `localStorage`?',
      options: [
        'It makes tokens readable by third-party analytics scripts',
        'It protects session tokens from being accessed by malicious JavaScript (XSS)',
        'It removes the need for HTTPS in production',
        'It allows unlimited token size',
      ],
      correctIndex: 1,
      explanation: '`HttpOnly` cookies cannot be read via `document.cookie`, reducing XSS token theft risk.',
    },
  ],
  system: [
    {
      question: 'Which caching strategy writes data to both the cache and the database simultaneously?',
      options: ['Cache-aside', 'Write-through', 'Write-behind', 'Read-only replica'],
      correctIndex: 1,
      explanation: 'Write-through keeps the cache immediately consistent with database writes.',
    },
    {
      question: 'Why do distributed systems use rate limiting at the API gateway?',
      options: [
        'To encrypt database backups',
        'To protect downstream services from traffic spikes, abuse, and cascading failures',
        'To compile frontend bundles',
        'To replace authentication',
      ],
      correctIndex: 1,
      explanation: 'Rate limiting bounds request throughput per client to preserve system availability.',
    },
    {
      question: 'What is the primary role of a message queue (e.g., RabbitMQ / SQS) between services?',
      options: [
        'Decoupling producers and consumers to absorb bursts and process background jobs asynchronously',
        'Replacing SQL primary keys',
        'Rendering server-side HTML',
        'Managing browser cookies',
      ],
      correctIndex: 0,
      explanation: 'Queues buffer work and let services scale and retry independently.',
    },
    {
      question: 'When does horizontal scaling outperform vertical scaling?',
      options: [
        'When a single machine already hits hardware limits and high availability across nodes is required',
        'When an app uses an in-memory local array for sessions without external state',
        'Only for single-user desktop apps',
        'When reducing code comments',
      ],
      correctIndex: 0,
      explanation: 'Horizontal scaling adds stateless nodes behind a load balancer for resilience and capacity.',
    },
    {
      question: 'Why is database indexing a tradeoff rather than free speed?',
      options: [
        'Indexes speed up reads/filters but add write overhead and storage cost on inserts/updates',
        'Indexes delete duplicate rows automatically',
        'Indexes disable backups',
        'Indexes only work for boolean fields',
      ],
      correctIndex: 0,
      explanation: 'Every insert or update must also maintain the index structures.',
    },
  ],
  general: [
    {
      question: 'What is the most effective habit right after completing a 1:1 mentorship session?',
      options: [
        'Wait several weeks before reviewing notes',
        'Document key takeaways, update milestone checkboxes, and practice the concept hands-on within 24 hours',
        'Skip feedback and delete the session agenda',
        'Switch to an unrelated topic immediately',
      ],
      correctIndex: 1,
      explanation: 'Active recall and immediate practice lock in what you learned during the session.',
    },
    {
      question: 'When debugging a complex issue you hit while practicing, what should you share with your mentor?',
      options: [
        'Only "It does not work"',
        'Expected behavior, actual error/output, minimal reproduction steps, and what you already tried',
        'A screenshot of an empty desktop',
        'Unrelated code from another project',
      ],
      correctIndex: 1,
      explanation: 'Clear reproduction context lets your mentor diagnose root causes quickly.',
    },
    {
      question: 'How do structured milestones help learners progress faster than passive tutorials?',
      options: [
        'They eliminate the need to write code or build anything',
        'They break large goals into verifiable, testable deliverables with clear checkpoints',
        'They guarantee zero bugs in production',
        'They replace documentation',
      ],
      correctIndex: 1,
      explanation: 'Concrete deliverables turn passive watching into measurable skill mastery.',
    },
    {
      question: 'What is the best way to prepare for a technical code review or architecture check-in?',
      options: [
        'Keep the scope small, write a brief summary of tradeoffs, and highlight areas where you want feedback',
        'Push thousands of unrelated lines without context',
        'Avoid running local builds before the call',
        'Disable error handling so logs stay empty',
      ],
      correctIndex: 0,
      explanation: 'Focused context helps mentors give high-signal architectural feedback.',
    },
    {
      question: 'If you miss a live mentorship session, what is the best catch-up workflow?',
      options: [
        'Ignore the missed session completely',
        'Review the mentor’s catch-up notes/recording, ask follow-up questions in the workspace thread, and complete the practice drill',
        'Create a duplicate account',
        'Cancel all future goals',
      ],
      correctIndex: 1,
      explanation: 'Using session catch-up notes/videos and the workspace thread keeps momentum uninterrupted.',
    },
  ],
};

export const getQuestionsForSkill = (skillName = '', title = '') => {
  const haystack = `${skillName} ${title}`.toLowerCase();
  if (/(react|frontend|ui|ux|css|html|next|tailwind|figma)/.test(haystack)) {
    return QUIZ_BANKS.react;
  }
  if (/(javascript|typescript|js|ts|es6|dom)/.test(haystack)) {
    return QUIZ_BANKS.javascript;
  }
  if (/(node|express|api|backend|mongo|sql|database|python|django|flask|go|java)/.test(haystack)) {
    return QUIZ_BANKS.backend;
  }
  if (/(system|architect|cloud|aws|docker|kubernetes|devops|scale|distributed)/.test(haystack)) {
    return QUIZ_BANKS.system;
  }
  return QUIZ_BANKS.general;
};
