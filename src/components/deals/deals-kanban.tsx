"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { updateDealStage } from "@/lib/actions/deals";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CLOSE_REASONS,
  DEAL_STAGES,
  getStageColor,
  getStageLabel,
} from "@/types/database";
import type { Deal, DealStage } from "@/types/database";
import { toast } from "sonner";

function DealCard({ deal }: { deal: Deal }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useSortable({ id: deal.id, data: { stage: deal.stage } });

  const style = {
    transform: CSS.Transform.toString(transform),
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="cursor-grab rounded-lg border border-border bg-card p-3 shadow-sm transition-colors hover:border-brand-teal/40 active:cursor-grabbing"
    >
      <Link
        href={`/deals/${deal.id}`}
        className="block"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="font-medium text-foreground">{deal.organization?.name}</p>
        <p className="text-xs text-muted-foreground">{deal.organization?.state}</p>
        {deal.next_step && (
          <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">
            {deal.next_step}
          </p>
        )}
        {deal.next_step_due && (
          <p className="mt-1 text-[11px] font-medium text-brand-teal-muted">
            Due {deal.next_step_due}
          </p>
        )}
      </Link>
    </div>
  );
}

function StageColumn({
  stage,
  deals,
}: {
  stage: (typeof DEAL_STAGES)[number];
  deals: Deal[];
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage.value });

  return (
    <div
      ref={setNodeRef}
      className={`flex w-72 shrink-0 flex-col rounded-xl border bg-muted/40 ${
        isOver ? "border-brand-teal ring-2 ring-brand-teal/20" : "border-border"
      }`}
    >
      <div className="flex items-center justify-between border-b border-border p-3">
        <Badge className={getStageColor(stage.value)}>{stage.label}</Badge>
        <span className="text-sm font-medium text-muted-foreground">{deals.length}</span>
      </div>
      <SortableContext
        items={deals.map((d) => d.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex min-h-[200px] flex-1 flex-col gap-2 p-2">
          {deals.map((deal) => (
            <DealCard key={deal.id} deal={deal} />
          ))}
          {deals.length === 0 && (
            <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-border/60 p-4">
              <p className="text-center text-xs text-muted-foreground/60">
                Drop deals here
              </p>
            </div>
          )}
        </div>
      </SortableContext>
    </div>
  );
}

export function DealsKanban({ deals }: { deals: Deal[] }) {
  const router = useRouter();
  const [items, setItems] = useState(deals);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [pendingClose, setPendingClose] = useState<{
    dealId: string;
    stage: "closed_won" | "closed_lost";
    orgName: string;
  } | null>(null);
  const [closeReason, setCloseReason] = useState("");
  const [saving, setSaving] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const byStage = DEAL_STAGES.reduce(
    (acc, stage) => {
      acc[stage.value] = items.filter((d) => d.stage === stage.value);
      return acc;
    },
    {} as Record<DealStage, Deal[]>
  );

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveId(null);
    if (!over) return;

    const dealId = active.id as string;
    const newStage = over.id as DealStage;
    if (!DEAL_STAGES.some((s) => s.value === newStage)) return;

    const deal = items.find((d) => d.id === dealId);
    if (!deal || deal.stage === newStage) return;

    if (newStage === "closed_won" || newStage === "closed_lost") {
      setCloseReason("");
      setPendingClose({
        dealId,
        stage: newStage,
        orgName: deal.organization?.name ?? "this deal",
      });
      return;
    }

    setItems((prev) =>
      prev.map((d) => (d.id === dealId ? { ...d, stage: newStage } : d))
    );

    const result = await updateDealStage(dealId, newStage);
    if ("error" in result && result.error) {
      toast.error(result.error);
      setItems(deals);
    } else {
      toast.success(`Moved to ${getStageLabel(newStage)}`);
    }
  }

  async function confirmClose() {
    if (!pendingClose) return;
    const { dealId, stage } = pendingClose;
    setSaving(true);
    setItems((prev) =>
      prev.map((d) => (d.id === dealId ? { ...d, stage } : d))
    );
    const result = await updateDealStage(
      dealId,
      stage,
      closeReason || undefined
    );
    setSaving(false);
    if ("error" in result && result.error) {
      toast.error(result.error);
      setItems(deals);
    } else {
      toast.success(`Moved to ${getStageLabel(stage)}`);
      router.refresh();
    }
    setPendingClose(null);
  }

  const activeDeal = activeId ? items.find((d) => d.id === activeId) : null;

  return (
    <DndContext
      sensors={sensors}
      onDragStart={(e) => setActiveId(e.active.id as string)}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 overflow-x-auto pb-4">
        {DEAL_STAGES.map((stage) => (
          <StageColumn
            key={stage.value}
            stage={stage}
            deals={byStage[stage.value]}
          />
        ))}
      </div>
      <DragOverlay>
        {activeDeal ? (
          <div className="rounded-lg border border-brand-teal bg-card p-3 shadow-lg">
            <p className="font-medium">{activeDeal.organization?.name}</p>
          </div>
        ) : null}
      </DragOverlay>
      <Dialog
        open={!!pendingClose}
        onOpenChange={(v) => !v && !saving && setPendingClose(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {pendingClose?.stage === "closed_won"
                ? "Mark as Closed Won?"
                : "Mark as Closed Lost?"}
            </DialogTitle>
            <DialogDescription>
              {pendingClose?.orgName} will move to{" "}
              {pendingClose ? getStageLabel(pendingClose.stage) : ""}. Pick a
              reason for the report.
            </DialogDescription>
          </DialogHeader>
          {pendingClose && (
            <div className="space-y-2">
              <Label>
                {pendingClose.stage === "closed_won"
                  ? "Win reason"
                  : "Loss reason"}
              </Label>
              <Select
                value={closeReason}
                onValueChange={(v) => v && setCloseReason(v)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a reason" />
                </SelectTrigger>
                <SelectContent>
                  {CLOSE_REASONS[pendingClose.stage].map((r) => (
                    <SelectItem key={r} value={r}>
                      {r}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setPendingClose(null)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button onClick={confirmClose} disabled={saving}>
              {saving ? "Saving..." : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DndContext>
  );
}
