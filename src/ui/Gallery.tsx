// Design-system gallery. The Settings dialog links to this view so every shared control can be
// checked in both appearances without adding a product Page or a Phase 4 feature.
import { Scroll, Text, View } from "nsh";
import { Badge, Input } from "shadcn-nsh";

import { Card, EmptyState, ListRow, Notice, SectionLabel, TextButton } from "./controls";
import { BookOpen } from "./icons";
import { typeScale } from "./scales";
import { tokens } from "./tokens";

export function Gallery() {
  return (
    <Scroll style={{ height: 520 }} contentClass="gap-3 p-2">
      <SectionLabel label="Buttons" />
      <View class="flex-row flex-wrap gap-2">
        <TextButton label="Gallery primary" text="Primary" primary onPress={() => {}} />
        <TextButton label="Gallery secondary" text="Secondary" onPress={() => {}} />
        <TextButton label="Gallery selected" text="Selected" selected onPress={() => {}} />
        <TextButton label="Gallery loading" text="Loading" loading onPress={() => {}} />
        <TextButton label="Gallery disabled" text="Disabled" disabled onPress={() => {}} />
        <TextButton label="Gallery destructive" text="Delete" destructive onPress={() => {}} />
      </View>
      <SectionLabel label="Fields" />
      <Input accessibilityLabel="Gallery input" placeholder="Input with a visible boundary" />
      <Input accessibilityLabel="Gallery disabled input" placeholder="Disabled input" disabled />
      <SectionLabel label="Lists" />
      <Card>
        <ListRow label="Default row" detail="12:40" icon={BookOpen} onPress={() => {}} />
        <ListRow label="Selected row with a long mixed-language title 浏览器渲染管线" detail="selected" icon={BookOpen} selected onPress={() => {}} />
      </Card>
      <SectionLabel label="Feedback" />
      <Notice tone="info" text="Capture is ready." />
      <Notice tone="success" text="The answer was filed to Wiki." />
      <Notice tone="error" text="The page could not be loaded." actionLabel="Try again" onAction={() => {}} />
      <View class="flex-row flex-wrap gap-1">
        <Badge>neutral</Badge>
        <Badge tone="info">info</Badge>
        <Badge tone="success">success</Badge>
        <Badge tone="warning">warning</Badge>
        <Badge tone="destructive">destructive</Badge>
      </View>
      <SectionLabel label="Empty state" />
      <Card style={{ height: 220 }}>
        <EmptyState icon={BookOpen} title="No Wiki pages yet" body="Capture a page, then ingest it from Sources." actionLabel="Open Sources" onAction={() => {}} />
      </Card>
      <Text style={{ color: tokens()["muted-foreground"], ...typeScale.caption }}>
        Switch the application appearance to check this gallery in Light and Dark.
      </Text>
    </Scroll>
  );
}
