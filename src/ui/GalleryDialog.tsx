import { signal, Text, View } from "nsh";
import { Dialog, DialogContent } from "shadcn-nsh";

import { Gallery } from "./Gallery";
import { TextButton } from "./controls";
import { tokens } from "./tokens";

const open = signal(false);

export function openGallery() {
  open.set(true);
}

export function GalleryDialog() {
  return (
    <Dialog open={open()} onOpenChange={(value: boolean) => open.set(value)}>
      <DialogContent width={720}>
        <View class="gap-2 p-3">
          <Text style={{ color: tokens().foreground, fontSize: 20, fontWeight: 600 }}>Component gallery</Text>
          <Gallery />
          <View class="flex-row justify-end">
            <TextButton label="Close component gallery" text="Close" onPress={() => open.set(false)} />
          </View>
        </View>
      </DialogContent>
    </Dialog>
  );
}
