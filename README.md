# Frontend Software Development Template

This template provides a minimal setup for new Front End projects with the following stack:

- Programming language: Typescript
- FE frameworks: React
- Build: Vite
- Routing: React Router
- API integration: React Query
- Styling: Tailwind & Shadcn

## Build & test:

Run `npm i && npm run dev`

## Creating new project/page/element:

Generate a [project/page/element] based on this [screenshot/mockup] to display this [data] following these rules:

### Architecture:

1. When a new route/submodule is added, add the route to `App.tsx`.

2. Create a new subfolder inside `src/views` that is the name of the new route/submodule.

3. `Index.tsx` inside src/views/[modules] should contain only high-level components.

4. High level components should be placed in src/components. Shared component can be placed directly at this directory. Large components which require sub-components should be in a subfolder with the name of the main component in kebab-case. Create the new subfolder at the correct directory it does not exist yet.

5. Low-level component handles maximum 1 API call each. Call the API using @tanstack/react-query `useQuery` hook following the example. Each low level component file can contain both the `LoadingSkeleton` and the main Component inside if clauses. The main component should be generated first and the `LoadingSkeleton` later to match the component. `LoadingSkeleton` should use the `Shacdn` library.

```
// src/components/user-management/UserList.js
import { useQuery } from '@tanstack/react-query';
import { fetchUsers } from '../queries/users';

function UserList() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['users'],
    queryFn: fetchUsers,
  });

  if (isLoading) {
    return <LoadingSkeleton />;
  }
  if (isError) {
    return <p>Error fetching users</p>;
  }

  return (
    <ul>
      {data.map((user) => (
        <li key={user.id}>{user.name}</li>
      ))}
    </ul>
  );
}
```

6. Query functions for useQuery hooks should be placed in api/[submodule]/[nameOfHook].tsx

```
// src/api/user-management/users.js
export const fetchUsers = async () => {
  const response = await fetch('/api/users');
  if (!response.ok) {
    throw new Error('Failed to fetch users');
  }
  return response.json();
};

export const fetchUser = async (id) => {
  const response = await fetch(`/api/users/${id}`);
  if (!response.ok) {
      throw new Error('Failed to fetch user');
  }
  return response.json();
}
```

7. Helper functions should be placed inside `src/lib/utils.ts`.

### Backend integration:

1. Each component should only handle one API call, if multiple API calls are needed, separate the component into smaller components
2. For API calls, use the library @tanstack/react-query, only one `QueryClientProvider` wrapper inside `App.tsx`, each child component inherits this query provider.

### Functional requirements:

1. Every new component/page must be responsive, catering to both mobile and laptop users.
2. Make sure that the user interface is intuitive to use, following design conventions.
3. When possible, add interactivity to enhance user experience.

### Libraries & Assets:

1. For charts, use Shadcn
2. For state management, use Zustand as much as possible. For more complex state management, use Redux.
3. Try to use existing components inside `src/components/ui`!
4. Avoid changing code outside of the current directory (views or components)

### Code Formatting:

Format the code according to Prettier default formatting

```
{
  "arrowParens": "always",
  "bracketSpacing": true,
  "endOfLine": "lf",
  "htmlWhitespaceSensitivity": "css",
  "insertPragma": false,
  "singleAttributePerLine": false,
  "bracketSameLine": false,
  "jsxBracketSameLine": false,
  "jsxSingleQuote": false,
  "printWidth": 80,
  "proseWrap": "preserve",
  "quoteProps": "as-needed",
  "requirePragma": false,
  "semi": true,
  "singleQuote": false,
  "tabWidth": 2,
  "trailingComma": "es5",
  "useTabs": false,
  "embeddedLanguageFormatting": "auto",
  "vueIndentScriptAndStyle": false,
  "experimentalTernaries": false
}
```

## Debugging:

1. Change the existing code as little as possible.
2. For any new elements needed, follow above instructions for new page/elements.
