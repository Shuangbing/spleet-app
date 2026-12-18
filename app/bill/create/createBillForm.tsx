"use client";
import { PlusIcon } from "@/components/icons/PlusIcon";
import { XIcon } from "@/components/icons/XIcon";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import CurrencySelect from "@/components/ui/currencySelect";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { CurrencyOption } from "@/lib/currency";
import { postData } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useOverlay } from "@/app/context/OverlayContext";
import RecentBills from "@/components/ui/recentBills";

const STEP = {
  INPUT_NEW_BILL: "INPUT_NEW_BILL",
  COMFIRM_NEW_BILL: "COMFIRM_NEW_BILL",
};

export default function CreateBillForm({ currencyOptions }: { currencyOptions: CurrencyOption[] }) {
  const t = useTranslations("CreateBill");
  const participantInputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState(STEP.INPUT_NEW_BILL);
  const [participants, setParticipants] = useState<string[]>([]);
  const [newParticipantName, setNewParticipantName] = useState("");
  const [billName, setBillName] = useState("");
  const [currencyMode, setCurrencyMode] = useState<"single" | "multi">("single");
  const [singleCurrency, setSingleCurrency] = useState("JPY");
  const [multiCurrencies, setMultiCurrencies] = useState<string[]>([]);
  const [currencyToAdd, setCurrencyToAdd] = useState("");
  const router = useRouter();
  const { showOverlay } = useOverlay();

  function addParticipant(name: string) {
    if (name.length === 0) {
      showOverlay(t("participantNameRequired"));
      return;
    }
    setParticipants([...participants, name]);
    setNewParticipantName("");
    participantInputRef.current?.focus();
  }

  function removeParticipant(indexToRemove: number) {
    setParticipants(participants.filter((_, index) => index !== indexToRemove));
  }

  function confirmNewBillForm() {
    if (billName.length === 0) {
      showOverlay(t("groupNameRequired"));
      return;
    }
    if (participants.length === 0) {
      showOverlay(t("atLeastOneParticipant"));
      return;
    }
    if (currencyMode === "multi" && multiCurrencies.length < 2) {
      showOverlay(t("atLeastTwoCurrencies"));
      return;
    }
    setStep(STEP.COMFIRM_NEW_BILL);
  }

  async function sendCreateBillRequest() {
    const data = {
      bill_name: billName,
      participants,
      currency_mode: currencyMode,
      currencies: currencyMode === "multi" ? multiCurrencies : [singleCurrency],
    };
    try {
      const { bill_id: billId } = await postData<{ bill_id: string }>(
        "/api/bill",
        data
      );
      if (!billId) {
        showOverlay(t("creationFailed"));
        return;
      }
      router.push(`/bill/${billId}`);
    } catch (e) {
      showOverlay(t("creationError"));
    }
  }

  return (
    <main className="flex-1 overflow-auto p-4 sm:p-6">
      <div className="mx-auto max-w-md">
        {step === STEP.INPUT_NEW_BILL ? (
          <>
            <Card className="mb-6">
              <CardHeader className="pb-0">
                <CardTitle>{t("newBillTitle")}</CardTitle>
                <CardDescription>{t("newBillDescription")}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">{t("billNameLabel")}</Label>
                  <Input
                    id="name"
                    value={billName}
                    onChange={(event) => setBillName(event.target.value)}
                    placeholder={t("billNamePlaceholder")}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="currency-mode">{t("currencyModeLabel")}</Label>
                  <Select
                    value={currencyMode}
                    onValueChange={(value) => setCurrencyMode(value === "multi" ? "multi" : "single")}
                  >
                    <SelectTrigger id="currency-mode">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="single">{t("singleCurrencyMode")}</SelectItem>
                      <SelectItem value="multi">{t("multiCurrencyMode")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {currencyMode === "single" ? (
                  <div className="space-y-2">
                    <Label htmlFor="single-currency">{t("currencyLabel")}</Label>
                    <CurrencySelect
                      id="single-currency"
                      options={currencyOptions}
                      value={singleCurrency}
                      onChange={(event) => setSingleCurrency(event.target.value)}
                    />
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Label htmlFor="add-currency">{t("supportedCurrencies")}</Label>
                    <p id="currency-help" className="text-sm text-gray-500 dark:text-gray-400">
                      {t("multiCurrencyHelp")}
                    </p>
                    <div className="flex gap-2">
                      <CurrencySelect
                        id="add-currency"
                        aria-describedby="currency-help"
                        options={currencyOptions.filter(({ code }) => !multiCurrencies.includes(code))}
                        placeholder={t("selectCurrency")}
                        value={currencyToAdd}
                        onChange={(event) => setCurrencyToAdd(event.target.value)}
                      />
                      <Button
                        size="icon"
                        variant="outline"
                        className="shrink-0"
                        disabled={!currencyToAdd}
                        onClick={() => {
                          setMultiCurrencies((currencies) =>
                            currencies.includes(currencyToAdd) ? currencies : [...currencies, currencyToAdd]
                          );
                          setCurrencyToAdd("");
                        }}
                      >
                        <PlusIcon className="h-4 w-4" />
                        <span className="sr-only">{t("addCurrency")}</span>
                      </Button>
                    </div>
                    <ul className="flex flex-wrap gap-2">
                      {multiCurrencies.map((code) => (
                        <li key={code} className="flex items-center gap-1 rounded-md border px-2 text-sm">
                          {code}
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7"
                            aria-label={t("removeCurrency", { code })}
                            onClick={() => setMultiCurrencies((currencies) => currencies.filter((item) => item !== code))}
                          >
                            <XIcon className="h-4 w-4" />
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="participants">{t("participantsLabel")}</Label>
                  <div className="grid gap-2">
                    <div className="flex items-center gap-2 pb-2">
                      <Input
                        id="participants"
                        ref={participantInputRef}
                        value={newParticipantName}
                        onChange={(event) =>
                          setNewParticipantName(event.target.value)
                        }
                        placeholder={t("addParticipant")}
                      />
                      <Button
                        size="icon"
                        variant="outline"
                        onClick={() => addParticipant(newParticipantName)}
                      >
                        <PlusIcon className="h-4 w-4" />
                        <span className="sr-only">{t("addParticipant")}</span>
                      </Button>
                    </div>

                    {participants.map((participant, index) => {
                      return (
                        <div
                          className="flex items-center justify-between"
                          key={`participant_${index}`}
                        >
                          <div className="flex items-center gap-2">
                            <Avatar
                              className="h-8 w-8 text-white"
                              username={participant}
                            />
                            <span className="font-medium">{participant}</span>
                          </div>
                          <Button
                            size="icon"
                            variant="outline"
                            onClick={() => removeParticipant(index)}
                          >
                            <XIcon className="h-4 w-4" />
                            <span className="sr-only">
                              {t("removeParticipant")}
                            </span>
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button className="w-full" onClick={() => confirmNewBillForm()}>
                  {t("nextButton")}
                </Button>
              </CardFooter>
            </Card>
            <RecentBills />
          </>
        ) : null}
        {step === STEP.COMFIRM_NEW_BILL ? (
          <Card>
            <CardHeader className="pb-0">
              <CardTitle>{t("billTitle", { billName })}</CardTitle>
              <CardDescription>
                {t("billDescription", { participants: participants.length })}
              </CardDescription>
              <CardDescription>
                {currencyMode === "multi" ? t("multiCurrencyMode") : t("singleCurrencyMode")}
                {" · "}
                {(currencyMode === "multi" ? multiCurrencies : [singleCurrency]).join(" / ")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4">
                {participants.map((participant, index) => (
                  <div
                    className="flex items-center justify-between"
                    key={`participant_list_${index}`}
                  >
                    <div className="flex items-center gap-2">
                      <Avatar
                        className="h-8 w-8 text-white"
                        username={participant}
                      />
                      <span className="font-medium">{participant}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
            <CardFooter className="gap-2">
              <Button variant="outline" onClick={() => setStep(STEP.INPUT_NEW_BILL)}>
                {t("backButton")}
              </Button>
              <Button
                className="w-full"
                onClick={() => sendCreateBillRequest()}
              >
                {t("createNewBillButton")}
              </Button>
            </CardFooter>
          </Card>
        ) : null}
      </div>
    </main>
  );
}
