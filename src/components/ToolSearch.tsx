import { useNavigate } from "react-router-dom";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { DialogTitle } from "@/components/ui/dialog";
import { CATEGORIES, searchText, toolsIn } from "@/lib/categories";
import { ToolIcon } from "@/components/ToolCard";

/** Loaded only when someone opens search, so cmdk stays out of the first load. */
const ToolSearch = ({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) => {
  const navigate = useNavigate();
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <DialogTitle className="sr-only">Search tools</DialogTitle>
      <CommandInput placeholder="Search tools: merge, password, photo size..." />
      <CommandList className="max-h-[60vh]">
        <CommandEmpty>No tool matches that.</CommandEmpty>
        {CATEGORIES.map((c) => (
          <CommandGroup key={c.id} heading={c.title}>
            {toolsIn(c).map((t) => (
              <CommandItem key={t.href} value={searchText(t)} onSelect={() => { onOpenChange(false); navigate(t.href); }} className="gap-3">
                <ToolIcon tool={t} className="h-9 w-9" />
                <span>{t.label}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
    </CommandDialog>
  );
};

export default ToolSearch;
