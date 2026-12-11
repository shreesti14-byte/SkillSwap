import PracticeItem from '../models/PracticeItem.js';

export const DEFAULT_PRACTICE_ITEMS = [
  // --- PRACTICE CHALLENGES (10 credits each) ---
  {
    slug: 'practice-react-hooks-state',
    title: 'React Hooks & State Architecture Drill',
    type: 'practice',
    skillTrack: 'React & Frontend',
    difficulty: 'beginner',
    description:
      'Practice core React hook patterns, reconciliation keys, and side-effect cleanup to build predictable UI components.',
    estimatedMinutes: 10,
    creditReward: 10,
    passingPercent: 60,
    order: 1,
    questions: [
      {
        question: 'Which hook lets you persist a mutable value across renders without triggering re-renders when it changes?',
        options: ['useState', 'useRef', 'useMemo', 'useCallback'],
        correctIndex: 1,
        explanation: '`useRef` returns a mutable `.current` container whose updates do not cause a re-render.',
      },
      {
        question: 'What happens if you omit the dependency array in `useEffect(() => { ... })`?',
        options: [
          'It runs only once on mount',
          'It runs after every single render',
          'It never runs',
          'React throws a compile error',
        ],
        correctIndex: 1,
        explanation: 'Without a dependency array, `useEffect` executes after every committed render.',
      },
      {
        question: 'Why should array indices generally be avoided as React `key` props in dynamic lists?',
        options: [
          'Keys must always be UUID strings',
          'Reordering, inserting, or deleting items shifts indices and can mix up component state',
          'Array indices break CSS Flexbox',
          'React does not allow numbers as keys',
        ],
        correctIndex: 1,
        explanation: 'Index keys bind DOM/component state to position rather than item identity.',
      },
      {
        question: 'When is `useMemo` genuinely beneficial?',
        options: [
          'For every primitive variable inside JSX',
          'When memoizing an expensive computation or stabilizing a reference passed to memoized children',
          'To fetch API data synchronously',
          'To replace `useState` for form inputs',
        ],
        correctIndex: 1,
        explanation: '`useMemo` avoids recomputing expensive derived values when dependencies stay unchanged.',
      },
      {
        question: 'In React, how do controlled form inputs manage their displayed value?',
        options: [
          'Through `document.getElementById`',
          'Via React state passed to `value` and updated in `onChange`',
          'Using CSS `:valid` pseudo-classes',
          'Automatically through `localStorage`',
        ],
        correctIndex: 1,
        explanation: 'Controlled inputs keep React state as the single source of truth.',
      },
    ],
  },
  {
    slug: 'practice-js-async-closures',
    title: 'Modern JavaScript: Async, Promises & Closures',
    type: 'practice',
    skillTrack: 'JavaScript & TypeScript',
    difficulty: 'intermediate',
    description:
      'Test your mastery of the event loop, closures, immutability, and async error handling in modern JS.',
    estimatedMinutes: 12,
    creditReward: 10,
    passingPercent: 60,
    order: 2,
    questions: [
      {
        question: 'What is a closure in JavaScript?',
        options: [
          'A syntax error when braces are unclosed',
          'A function that retains access to variables from its lexical outer scope even after the outer function returns',
          'A built-in method to freeze objects',
          'A special type of Promise rejection',
        ],
        correctIndex: 1,
        explanation: 'Closures capture their lexical environment when defined.',
      },
      {
        question: 'Which queue has higher priority in the JavaScript event loop right after the call stack clears?',
        options: [
          'Macrotask queue (`setTimeout`)',
          'Microtask queue (`Promise.then`, `queueMicrotask`)',
          'Animation frame queue only',
          'Network I/O thread pool',
        ],
        correctIndex: 1,
        explanation: 'All pending microtasks drain before the next macrotask runs.',
      },
      {
        question: 'What does the nullish coalescing operator (`a ?? b`) check before falling back to `b`?',
        options: [
          'Whether `a` is any falsy value (including `0` and `""`)',
          'Only whether `a` is `null` or `undefined`',
          'Whether `a` is `NaN`',
          'Whether `b` is truthy',
        ],
        correctIndex: 1,
        explanation: '`??` preserves `0`, `false`, and `""` and only falls back on `null` or `undefined`.',
      },
      {
        question: 'How do you run two independent `fetch` calls concurrently and wait for both?',
        options: [
          'Await each one sequentially on separate lines',
          'Use `await Promise.all([fetch(url1), fetch(url2)])`',
          'Wrap them inside `JSON.stringify`',
          'Call `setTimeout` between them',
        ],
        correctIndex: 1,
        explanation: '`Promise.all` executes independent async requests in parallel.',
      },
      {
        question: 'Which array method returns a new array containing only elements that pass a predicate test?',
        options: ['map', 'filter', 'forEach', 'some'],
        correctIndex: 1,
        explanation: '`filter` returns a shallow copy array of matching elements without mutating the original.',
      },
    ],
  },
  {
    slug: 'practice-node-rest-security',
    title: 'Node.js, Express & API Security Practice',
    type: 'practice',
    skillTrack: 'Node.js & APIs',
    difficulty: 'intermediate',
    description:
      'Sharpen your backend engineering instincts around status codes, validation, authentication, and safe database queries.',
    estimatedMinutes: 12,
    creditReward: 10,
    passingPercent: 60,
    order: 3,
    questions: [
      {
        question: 'Why should Express APIs validate `req.body` with schemas like Zod before touching the database?',
        options: [
          'To slow down API responses intentionally',
          'To reject malformed fields early, enforce types, and prevent unexpected operator injection',
          'Because MongoDB cannot store strings otherwise',
          'To skip authentication middleware',
        ],
        correctIndex: 1,
        explanation: 'Schema validation enforces strict data contracts at the boundary.',
      },
      {
        question: 'Which HTTP status code represents an authenticated user lacking permission for an admin action?',
        options: ['401 Unauthorized', '403 Forbidden', '404 Not Found', '409 Conflict'],
        correctIndex: 1,
        explanation: '401 means unauthenticated; 403 means authenticated but forbidden.',
      },
      {
        question: 'What does `select("-password")` do in a Mongoose query?',
        options: [
          'Deletes the password from the database permanently',
          'Excludes the password field from the returned query document',
          'Encrypts the password with AES',
          'Forces password reset on next login',
        ],
        correctIndex: 1,
        explanation: 'Projection with `-password` prevents sensitive hashes from leaking in API responses.',
      },
      {
        question: 'When updating a MongoDB balance concurrently, why is `$inc` with a condition safer than read-then-write?',
        options: [
          'It uses less RAM in React',
          'Atomic conditional updates prevent race conditions and negative-balance double-spends',
          'Read-then-write is unsupported in Node.js',
          '`$inc` automatically creates REST endpoints',
        ],
        correctIndex: 1,
        explanation: 'Atomic database operators prevent lost updates under concurrent traffic.',
      },
      {
        question: 'What is the main purpose of `helmet` middleware in an Express server?',
        options: [
          'Compressing PNG images',
          'Setting protective HTTP security headers (XSS, frameguard, content-type sniffing)',
          'Generating Mongoose schemas',
          'Sending OTP emails',
        ],
        correctIndex: 1,
        explanation: 'Helmet configures standard HTTP security headers automatically.',
      },
    ],
  },
  {
    slug: 'practice-sql-data-modeling',
    title: 'SQL Queries & Database Modeling Drill',
    type: 'practice',
    skillTrack: 'SQL & Databases',
    difficulty: 'beginner',
    description:
      'Practice joins, aggregations, indexing basics, and schema normalization for clean data modeling.',
    estimatedMinutes: 10,
    creditReward: 10,
    passingPercent: 60,
    order: 4,
    questions: [
      {
        question: 'Which SQL clause filters groups AFTER `GROUP BY` aggregation has been computed?',
        options: ['WHERE', 'HAVING', 'ORDER BY', 'DISTINCT'],
        correctIndex: 1,
        explanation: '`WHERE` filters rows before grouping; `HAVING` filters grouped aggregate results.',
      },
      {
        question: 'What does a `LEFT JOIN` return when a row in the left table has no match in the right table?',
        options: [
          'The left row is dropped completely',
          'The left row is kept with `NULL` values for the right table columns',
          'The database throws a foreign key error',
          'It duplicates all rows from the right table',
        ],
        correctIndex: 1,
        explanation: '`LEFT JOIN` preserves all rows from the left table.',
      },
      {
        question: 'Which constraint guarantees every value in a column is distinct and not null for primary identification?',
        options: ['DEFAULT', 'PRIMARY KEY', 'CHECK', 'INDEX'],
        correctIndex: 1,
        explanation: 'A `PRIMARY KEY` uniquely identifies each row and disallows `NULL`.',
      },
      {
        question: 'What is a compound (composite) index useful for?',
        options: [
          'Queries that frequently filter or sort by multiple columns together in index prefix order',
          'Replacing backups',
          'Converting JSON into CSV',
          'Disabling transactions',
        ],
        correctIndex: 0,
        explanation: 'Composite indexes accelerate multi-column lookups following the leftmost prefix rule.',
      },
      {
        question: 'Why do we normalize relational tables using foreign keys instead of duplicating user details on every order row?',
        options: [
          'To make tables impossible to join',
          'To eliminate update anomalies and maintain a single source of truth',
          'Because strings cannot appear in two tables',
          'To increase duplicate storage',
        ],
        correctIndex: 1,
        explanation: 'Normalization keeps shared attributes consistent when updated.',
      },
    ],
  },

  // --- HANDS-ON ASSIGNMENTS (25 credits each) ---
  {
    slug: 'assignment-react-filter-hook',
    title: 'Assignment: Build a Debounced Search & Filter Hook',
    type: 'assignment',
    skillTrack: 'React & Frontend',
    difficulty: 'intermediate',
    description:
      'Design and write out a clean custom React hook `useDebouncedFilters` that syncs search text, category pills, and pagination with URL query parameters.',
    estimatedMinutes: 30,
    creditReward: 25,
    passingPercent: 100,
    order: 5,
    assignmentPrompt:
      'Write an implementation plan or code snippet explaining how you would structure `useDebouncedFilters`: (1) debounce search input by 300ms without leaking timers, (2) reset `page` back to `1` whenever filters change, and (3) keep URL search params synchronized cleanly.',
    assignmentDeliverables: [
      'Debounced search value with proper `clearTimeout` cleanup',
      'Reset pagination to page 1 on filter or search change',
      'Clean URLSearchParams synchronization without infinite re-render loops',
    ],
  },
  {
    slug: 'assignment-api-idempotency-design',
    title: 'Assignment: Idempotent Credit & Booking API Spec',
    type: 'assignment',
    skillTrack: 'Node.js & APIs',
    difficulty: 'intermediate',
    description:
      'Architect a safe booking endpoint that deducts credits from a learner wallet without double-charging on network retries.',
    estimatedMinutes: 35,
    creditReward: 25,
    passingPercent: 100,
    order: 6,
    assignmentPrompt:
      'Document how your `POST /bookings` handler prevents race conditions: specify your atomic balance check (`balance >= cost`), unique idempotency key format, rollback/refund strategy if a downstream step fails, and expected HTTP error codes (`400`, `402/409`).',
    assignmentDeliverables: [
      'Atomic conditional balance deduction query',
      'Unique idempotency key strategy to block duplicate retries',
      'Failure rollback & HTTP status code mapping',
    ],
  },
  {
    slug: 'assignment-ux-onboarding-audit',
    title: 'Assignment: Learner Onboarding & Accessibility Audit',
    type: 'assignment',
    skillTrack: 'UI/UX Design',
    difficulty: 'beginner',
    description:
      'Evaluate a SaaS mentorship onboarding flow and propose concrete UX & WCAG accessibility improvements.',
    estimatedMinutes: 25,
    creditReward: 25,
    passingPercent: 100,
    order: 7,
    assignmentPrompt:
      'List 3 specific friction points a first-time learner faces when picking a mentor and booking a session, and write concrete UI fixes covering contrast, keyboard focus states, clear empty states, and credit cost transparency.',
    assignmentDeliverables: [
      'Identified 3 concrete onboarding friction points',
      'Proposed WCAG-friendly contrast, labels, and keyboard navigation fixes',
      'Defined clear empty-state and credit-cost confirmation UX',
    ],
  },

  // --- CERTIFICATION EXAMS (40 credits each) ---
  {
    slug: 'exam-fullstack-web-certification',
    title: 'Exam: Full-Stack Web Engineering Assessment',
    type: 'exam',
    skillTrack: 'React & Frontend',
    difficulty: 'advanced',
    description:
      '10-question comprehensive assessment covering React architecture, REST APIs, authentication, state management, and performance. Score 70%+ to pass and earn +40 credits.',
    estimatedMinutes: 20,
    creditReward: 40,
    passingPercent: 70,
    order: 8,
    questions: [
      {
        question: 'Which HTTP method is idempotent by specification for replacing a full resource at a known URI?',
        options: ['POST', 'PUT', 'PATCH', 'CONNECT'],
        correctIndex: 1,
        explanation: 'PUT replaces the target resource idempotently.',
      },
      {
        question: 'In React, why must hooks never be called conditionally inside an `if` block?',
        options: [
          'Hooks rely on consistent call order across every render to match internal fiber state slots',
          'JavaScript forbids functions inside `if` statements',
          'Vite strips `if` statements in production builds',
          'Conditional hooks cause infinite network loops automatically',
        ],
        correctIndex: 0,
        explanation: 'React tracks hook state by call index across renders.',
      },
      {
        question: 'What is the safest way to prevent CSRF when using cookie-based authentication?',
        options: [
          'Store passwords in plain text',
          'Use `SameSite=Lax` or `Strict` cookies along with CORS origin allowlisting',
          'Disable HTTPS locally',
          'Send tokens in URL query strings',
        ],
        correctIndex: 1,
        explanation: 'SameSite cookies and strict origin validation block cross-site forged requests.',
      },
      {
        question: 'Which React optimization splits bundle chunks dynamically per route to reduce initial load?',
        options: [
          '`React.lazy` with `Suspense` and dynamic `import()`',
          'Adding more `console.log` calls',
          'Duplicating CSS files',
          'Disabling Vite tree-shaking',
        ],
        correctIndex: 0,
        explanation: 'Dynamic `import()` enables code-splitting into on-demand chunks.',
      },
      {
        question: 'Why is pagination (`page` + `limit`) critical on list endpoints like `/api/users` or `/api/transactions`?',
        options: [
          'It hides database schemas',
          'It bounds memory usage, query latency, and payload size as collections grow',
          'MongoDB only stores 10 documents per collection',
          'It replaces indexes',
        ],
        correctIndex: 1,
        explanation: 'Bounded pages keep response times predictable at scale.',
      },
      {
        question: 'What does `409 Conflict` communicate cleanly in a booking API?',
        options: [
          'The server crashed',
          'The requested slot or unique resource state conflicts with an existing booking or duplicate record',
          'The user is not logged in',
          'The endpoint was deleted permanently',
        ],
        correctIndex: 1,
        explanation: '409 indicates a state conflict such as double-booking or duplicate entry.',
      },
      {
        question: 'In Tailwind CSS, how do utility classes like `dark:bg-slate-900` work when class-based dark mode is enabled?',
        options: [
          'They apply when a parent element (such as `<html>`) has the `.dark` class',
          'They only work on Safari',
          'They require inline `<style>` tags on every div',
          'They convert PNGs to dark mode',
        ],
        correctIndex: 0,
        explanation: 'Class-based dark mode toggles styles via the `.dark` root class.',
      },
      {
        question: 'What happens when a Promise rejection inside an Express `async` route handler is NOT caught?',
        options: [
          'Express 4 automatically formats it as JSON 400',
          'Without `asyncHandler` or `try/catch/next(err)`, the request can hang or crash the process',
          'Mongoose retries it 10 times',
          'The browser automatically fixes the payload',
        ],
        correctIndex: 1,
        explanation: 'Wrapping async handlers ensures errors reach Express error middleware.',
      },
      {
        question: 'Why should `VITE_API_URL` or public keys never hold private database credentials or JWT secrets?',
        options: [
          'Frontend env variables are bundled into client JS visible to anyone in browser DevTools',
          'Vite deletes strings longer than 10 characters',
          'Browsers cannot read `.env` files',
          'Only Python can read secrets',
        ],
        correctIndex: 0,
        explanation: 'Anything bundled for the browser is public; secrets belong strictly on the backend.',
      },
      {
        question: 'When should optimistic UI updates be rolled back?',
        options: [
          'Always after 5 seconds',
          'Whenever the server mutation fails (`onError`), restoring previous cache state',
          'Before sending the request',
          'Never, even on 500 errors',
        ],
        correctIndex: 1,
        explanation: 'Rolling back on error keeps client UI truthful to persisted server state.',
      },
    ],
  },
  {
    slug: 'exam-system-design-cloud-assessment',
    title: 'Exam: System Design & Cloud Architecture',
    type: 'exam',
    skillTrack: 'System Design & Cloud',
    difficulty: 'advanced',
    description:
      '10-question exam testing scalability, caching, queues, rate limiting, and cloud reliability. Score 70%+ to pass and earn +40 credits.',
    estimatedMinutes: 20,
    creditReward: 40,
    passingPercent: 70,
    order: 9,
    questions: [
      {
        question: 'Why do stateless API servers scale horizontally more easily than stateful ones?',
        options: [
          'Any healthy instance behind a load balancer can handle any request without sticky session coupling',
          'Stateless servers do not need databases',
          'Stateless servers never use HTTPS',
          'They bypass DNS resolution',
        ],
        correctIndex: 0,
        explanation: 'Externalizing state to DB/Redis allows seamless horizontal autoscaling.',
      },
      {
        question: 'What problem does a CDN (Content Delivery Network) solve best?',
        options: [
          'Running SQL joins faster',
          'Serving static assets and cacheable responses from edge locations close to users with low latency',
          'Replacing database primary keys',
          'Hashing user passwords on the client',
        ],
        correctIndex: 1,
        explanation: 'CDNs reduce round-trip latency and offload origin bandwidth.',
      },
      {
        question: 'What is "cache stampede" (thundering herd) when a popular cache key expires?',
        options: [
          'Many concurrent requests miss the cache simultaneously and overwhelm the origin database',
          'The browser clears cookies',
          'Disk storage doubles automatically',
          'DNS TTL increases to 1 year',
        ],
        correctIndex: 0,
        explanation: 'Request coalescing, jittered TTLs, or background refresh prevent stampedes.',
      },
      {
        question: 'Why are dead-letter queues (DLQs) important in event-driven architectures?',
        options: [
          'They delete all incoming messages immediately',
          'They isolate messages that repeatedly fail processing so they can be inspected without blocking healthy traffic',
          'They encrypt CSS files',
          'They replace load balancers',
        ],
        correctIndex: 1,
        explanation: 'DLQs prevent poison-pill messages from stalling consumer workers.',
      },
      {
        question: 'Which consistency tradeoff does the CAP theorem describe during a network partition?',
        options: [
          'Choosing between Consistency (every read sees latest write) and Availability (every node responds)',
          'Choosing between CSS Grid and Flexbox',
          'Choosing between TCP and HTTP/2 headers',
          'Choosing between SQL and TypeScript',
        ],
        correctIndex: 0,
        explanation: 'During a partition (P), distributed stores trade off C vs A.',
      },
      {
        question: 'Why use exponential backoff with jitter when retrying failed downstream service calls?',
        options: [
          'To synchronize all retries to hit the exact same millisecond',
          'To space out retries gradually and avoid synchronized retry storms on a recovering service',
          'To disable timeouts',
          'To double database disk usage',
        ],
        correctIndex: 1,
        explanation: 'Jitter spreads retry load so recovering dependencies aren’t re-overwhelmed.',
      },
      {
        question: 'What is the purpose of health check endpoints like `/api/health` in cloud deployments?',
        options: [
          'Allowing load balancers and orchestrators to verify instance readiness and route traffic safely',
          'Serving user avatars',
          'Bypassing authentication for admin routes',
          'Compiling React components',
        ],
        correctIndex: 0,
        explanation: 'Health probes automate zero-downtime rollouts and unhealthy instance replacement.',
      },
      {
        question: 'When designing a read-heavy analytics feed, which pattern reduces load on the primary write database?',
        options: [
          'Read replicas and/or short-TTL caching for aggregated stats',
          'Running full collection scans on every keystroke',
          'Storing logs inside JWT cookies',
          'Removing all indexes',
        ],
        correctIndex: 0,
        explanation: 'Read replicas and caching isolate heavy read traffic from transactional writes.',
      },
      {
        question: 'Why are unique database constraints still required even if the application checks for duplicates beforehand?',
        options: [
          'Application-level checks alone have race windows under concurrent requests; DB unique indexes enforce truth atomically',
          'Application code cannot run `if` statements',
          'Databases ignore `INSERT` without unique keys',
          'Unique constraints compress strings',
        ],
        correctIndex: 0,
        explanation: 'Only database-level unique constraints guarantee mutual exclusion across concurrent workers.',
      },
      {
        question: 'What makes a serverless backend (like Vercel Functions) sensitive to cold starts and filesystem state?',
        options: [
          'Instances spin up on demand and local disk (`/tmp`) is ephemeral and not shared across invocations',
          'Serverless functions cannot connect to MongoDB',
          'HTTP headers are unsupported',
          'JSON responses are disabled',
        ],
        correctIndex: 0,
        explanation: 'Serverless workers should stay stateless and persist files/state externally.',
      },
    ],
  },
];

let practiceSeedPromise = null;

export const ensurePracticeCatalogSeeded = async (force = false) => {
  if (practiceSeedPromise && !force) return practiceSeedPromise;

  practiceSeedPromise = (async () => {
    for (const item of DEFAULT_PRACTICE_ITEMS) {
      await PracticeItem.updateOne(
        { slug: item.slug },
        { $setOnInsert: item },
        { upsert: true }
      );
    }
  })().catch((err) => {
    practiceSeedPromise = null;
    throw err;
  });

  return practiceSeedPromise;
};
