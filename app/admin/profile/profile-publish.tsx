import type { ComponentProps } from "react";

import { EditorialPublish } from "../editorial/editorial-publish";

export function ProfilePublish(
  props: Omit<ComponentProps<typeof EditorialPublish>, "section">
) {
  return <EditorialPublish {...props} section="profile" />;
}
