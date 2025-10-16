import { safe_request } from "../helpers";

export const create_notion_client = (token: string) => {
  return {
    fetch_page: (id: string): Promise<NotionPage> =>
      safe_request(`https://api.notion.com/v1/pages/${id}`, {
        headers: {
          "notion-version": "2022-06-28",
          Authorization: `Bearer ${token}`,
        },
      }).then((res) => res.json()),
    fetch_property: (
      page_id: string,
      property_id: string
    ): Promise<NotionPropertyPage> =>
      safe_request(
        `https://api.notion.com/v1/pages/${page_id}/properties/${property_id}`,
        {
          headers: {
            "notion-version": "2022-06-28",
            Authorization: `Bearer ${token}`,
          },
        }
      ).then((res) => res.json()),
  };
};

export type NotionClient = ReturnType<typeof create_notion_client>;

export interface NotionPage {
  properties: Record<
    string,
    {
      id: string;
      type: string;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      [key: string]: any;
    }
  >;
}

export interface NotionPropertyPage {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  results: Array<any>;
}
