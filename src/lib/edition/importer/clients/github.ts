import { safe_request } from "../helpers";

export const create_github_client = (token: string) => {
  const headers = {
    Authorization: `Bearer ${token}`,
  };
  return {
    fetch_refs: (branch: string): Promise<{ object: { sha: string } }> =>
      safe_request(
        `https://api.github.com/repos/satquiztime/satquiz/git/refs/heads/${branch}`,
        {
          headers,
        }
      ).then((res) => res.json()),
    fetch_branch: (branch: string) =>
      safe_request(
        `https://api.github.com/repos/satquiztime/satquiz/branches/${branch}`,
        {
          headers,
        }
      ),
    create_branch: ({ branch, sha }: { branch: string; sha: string }) =>
      safe_request(
        `https://api.github.com/repos/satquiztime/satquiz/git/refs`,
        {
          method: "POST",
          body: JSON.stringify({ ref: `refs/heads/${branch}`, sha }),
          headers: {
            ...headers,
            "Content-Type": "application/json",
          },
        }
      ),
    create_file: ({
      path,
      branch,
      content,
      encoding,
    }: GithubFile & {
      branch: string;
    }) =>
      safe_request(
        `https://api.github.com/repos/satquiztime/satquiz/contents/${path}`,
        {
          method: "PUT",
          body: JSON.stringify({
            message: `feat: add ${path}`,
            branch,
            content,
            encoding,
          }),
          headers: {
            ...headers,
            "Content-Type": "application/json",
          },
        }
      ),
    create_pr: ({
      edition,
      head,
      base,
    }: {
      edition: string;
      head: string;
      base: string;
    }) =>
      safe_request(`https://api.github.com/repos/satquiztime/satquiz/pulls`, {
        method: "POST",
        body: JSON.stringify({
          title: `feat: add edition ${edition}`,
          head,
          base,
        }),
        headers: {
          ...headers,
          "Content-Type": "application/json",
        },
      }),
  };
};

export type GithubClient = ReturnType<typeof create_github_client>;

export interface GithubFile {
  path: string;
  content: string;
  encoding?: "base64";
}
