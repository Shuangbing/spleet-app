import React from "react";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./card";
import { Avatar } from "./avatar";
import type { Participant } from "@/lib/redis";

interface BillHeaderProps {
  billName: string;
  participants: Participant[];
  currencies?: string[];
}

const BillHeader: React.FC<BillHeaderProps> = ({ billName, participants, currencies }) => {
  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="mb-2">{billName}</CardTitle>
        {currencies && <CardDescription>{currencies.join(" / ")}</CardDescription>}
        <CardDescription className="flex flex-wrap gap-1">
          {participants.map((participant) => (
            <Avatar
              className="h-8 w-8 text-white"
              key={`header_avatar_${participant.id}`}
              username={participant.name}
            />
          ))}
        </CardDescription>
      </CardHeader>
    </Card>
  );
};

export default BillHeader;
