import { useState, useEffect } from "react";
import {
    useEmailSenders,
    useCreateEmailSender,
    useUpdateEmailSender,
    useDeleteEmailSender,
    useEmailSettings,
    useUpdateEmailSetting,
    useRecipients,
    useSendEmail,
    useDeadlines,
    usePreferences
} from "@/hooks/use-api";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Mail,
    Plus,
    Trash2,
    Edit2,
    Send,
    Search,
    Users as UsersIcon,
    Bell,
    Settings2,
    CalendarClock
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { type EmailSender, type User, type Deadline } from "@shared/schema";

export default function AdminNotifications() {
    const { data: senders = [] } = useEmailSenders();
    const { data: recipients = [] } = useRecipients();
    const { data: deadlines = [] } = useDeadlines();
    const { data: preferences = [] } = usePreferences();
    const { data: settings = [] } = useEmailSettings();
    const { toast } = useToast();

    const createSender = useCreateEmailSender();
    const updateSender = useUpdateEmailSender();
    const deleteSender = useDeleteEmailSender();
    const updateSetting = useUpdateEmailSetting();
    const sendEmail = useSendEmail();

    // Form State
    const [selectedSenderId, setSelectedSenderId] = useState<string>("");
    const [selectedDeadlineId, setSelectedDeadlineId] = useState<string>("");
    const [subject, setSubject] = useState("");
    const [body, setBody] = useState("");
    const [search, setSearch] = useState("");
    const [selectedRecipientIds, setSelectedRecipientIds] = useState<number[]>([]);
    const [pendingDeadlineId, setPendingDeadlineId] = useState<string>("");

    // Sender Management State
    const [isSenderModalOpen, setIsSenderModalOpen] = useState(false);
    const [editingSender, setEditingSender] = useState<EmailSender | null>(null);
    const [senderEmail, setSenderEmail] = useState("");
    const [senderPassword, setSenderPassword] = useState("");

    // Default Template Modal
    const [isDefaultModalOpen, setIsDefaultModalOpen] = useState(false);
    const [defaultSubject, setDefaultSubject] = useState("");
    const [defaultBody, setDefaultBody] = useState("");

    // Initialize defaults
    useEffect(() => {
        if (settings.length > 0) {
            const sub = settings.find(s => s.key === "default_subject")?.value || "Reminder: Faculty Preference Submission Deadline";
            const bdy = settings.find(s => s.key === "default_body")?.value || "Dear Faculty,\n\nThis is a reminder that you have {{TIME_LEFT}} left to submit your preferences for the {{DEADLINE_NAME}} deadline.\n\nPlease ensure your preferences are submitted via the portal before the deadline.\n\nRegards,\nAdmin";
            setDefaultSubject(sub);
            setDefaultBody(bdy);

            // Auto-populate current fields if empty
            if (!subject) setSubject(sub);
            if (!body) setBody(bdy);
        }
    }, [settings]);

    // Handle auto-population based on deadline
    useEffect(() => {
        if (selectedDeadlineId && deadlines.length > 0) {
            const deadline = deadlines.find(d => d.id === parseInt(selectedDeadlineId));
            if (deadline) {
                const timeLeft = calculateTimeLeft(deadline.deadlineTimestamp);
                let newBody = defaultBody
                    .replace("{{TIME_LEFT}}", timeLeft)
                    .replace("{{DEADLINE_NAME}}", deadline.name || "upcoming");
                setBody(newBody);
            }
        }
    }, [selectedDeadlineId, deadlines, defaultBody]);

    const calculateTimeLeft = (timestamp: string | Date) => {
        const diff = new Date(timestamp).getTime() - new Date().getTime();
        if (diff <= 0) return "0 days and 0 hours";
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        return `${days} days and ${hours} hours`;
    };

    const handleCreateOrUpdateSender = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingSender) {
            updateSender.mutate({ id: editingSender.id, data: { email: senderEmail, appPassword: senderPassword } }, {
                onSuccess: () => {
                    setEditingSender(null);
                    setSenderEmail("");
                    setSenderPassword("");
                }
            });
        } else {
            createSender.mutate({ email: senderEmail, appPassword: senderPassword }, {
                onSuccess: () => {
                    setSenderEmail("");
                    setSenderPassword("");
                }
            });
        }
    };

    const handleUpdateDefaults = (e: React.FormEvent) => {
        e.preventDefault();
        updateSetting.mutate({ key: "default_subject", value: defaultSubject });
        updateSetting.mutate({ key: "default_body", value: defaultBody }, {
            onSuccess: () => {
                setIsDefaultModalOpen(false);
            }
        });
    };

    const handleSend = () => {
        if (!selectedSenderId) {
            toast({ title: "Error", description: "Please select a sender", variant: "destructive" });
            return;
        }
        if (selectedRecipientIds.length === 0) {
            toast({ title: "Error", description: "Please select at least one recipient", variant: "destructive" });
            return;
        }
        if (!subject || !body) {
            toast({ title: "Error", description: "Subject and Body are required", variant: "destructive" });
            return;
        }

        sendEmail.mutate({
            senderId: parseInt(selectedSenderId),
            recipientIds: selectedRecipientIds,
            subject,
            body,
        }, {
            onSuccess: () => {
                setSelectedRecipientIds([]);
            }
        });
    };

    const filteredRecipients = recipients.filter(u =>
        u.name.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase())
    );

    const toggleRecipient = (id: number) => {
        setSelectedRecipientIds(prev =>
            prev.includes(id) ? prev.filter(rid => rid !== id) : [...prev, id]
        );
    };

    const selectRecipients = (type: "ALL" | "FACULTY" | "ADMIN" | "PENDING") => {
        if (type === "ALL") {
            setSelectedRecipientIds(recipients.map(u => u.id));
        } else if (type === "FACULTY" || type === "ADMIN") {
            setSelectedRecipientIds(recipients.filter(u => u.role === type).map(u => u.id));
        } else if (type === "PENDING") {
            if (!pendingDeadlineId) {
                toast({ title: "Guidance", description: "Please select a deadline from the 'Pending for' dropdown first" });
                return;
            }

            const deadlineId = parseInt(pendingDeadlineId);
            // Find faculty who have NOT submitted for this deadline
            const submittedFacultyIds = new Set(
                preferences
                    .filter(p => p.deadlineId === deadlineId)
                    .map(p => p.facultyId)
            );

            const pendingFaculty = recipients.filter(u =>
                u.role === "FACULTY" && !submittedFacultyIds.has(u.id)
            );

            setSelectedRecipientIds(pendingFaculty.map(u => u.id));
            toast({
                title: "Selection Updated",
                description: `Selected ${pendingFaculty.length} faculty members who haven't submitted for this deadline.`
            });
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500 max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-serif font-bold text-foreground flex items-center gap-2">
                        <Bell className="h-6 w-6 text-primary" /> Notifications
                    </h2>
                    <p className="text-muted-foreground mt-1">Send email reminders and updates to faculty and admins</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setIsSenderModalOpen(true)} className="rounded-xl gap-2 border-primary/20 hover:bg-primary/5">
                        <Settings2 className="h-4 w-4" /> Edit Senders
                    </Button>
                    <Button variant="outline" onClick={() => setIsDefaultModalOpen(true)} className="rounded-xl gap-2 border-primary/20 hover:bg-primary/5">
                        <Edit2 className="h-4 w-4" /> Edit Default Email
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Email Composition Section */}
                <div className="lg:col-span-12 xl:col-span-7 space-y-6">
                    <Card className="border-none shadow-xl shadow-black/5 rounded-2xl overflow-hidden">
                        <CardHeader className="bg-primary/5 border-b border-primary/10">
                            <CardTitle className="font-serif text-lg flex items-center gap-2">
                                <Mail className="h-5 w-5 text-primary" /> Compose Notification
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-6 space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label className="text-sm font-semibold">From</Label>
                                    <Select value={selectedSenderId} onValueChange={setSelectedSenderId}>
                                        <SelectTrigger className="rounded-xl h-11">
                                            <SelectValue placeholder="Select sender email" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {senders.map(s => (
                                                <SelectItem key={s.id} value={s.id.toString()}>{s.email}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-sm font-semibold">Related Deadline (Optional)</Label>
                                    <Select value={selectedDeadlineId} onValueChange={setSelectedDeadlineId}>
                                        <SelectTrigger className="rounded-xl h-11">
                                            <SelectValue placeholder="Autofill based on deadline" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {deadlines.map(d => (
                                                <SelectItem key={d.id} value={d.id.toString()}>
                                                    {d.name} ({new Date(d.deadlineTimestamp).toLocaleDateString()})
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label className="text-sm font-semibold">Email Subject</Label>
                                <Input
                                    value={subject}
                                    onChange={e => setSubject(e.target.value)}
                                    placeholder="Subject line..."
                                    className="rounded-xl h-11"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label className="text-sm font-semibold">Email Body</Label>
                                <Textarea
                                    value={body}
                                    onChange={e => setBody(e.target.value)}
                                    placeholder="Compose your message here..."
                                    className="rounded-xl min-h-[300px] resize-none focus-visible:ring-primary/20"
                                />
                            </div>

                            <div className="pt-4 border-t border-border/50 flex justify-between items-center">
                                <p className="text-xs text-muted-foreground flex items-center gap-1">
                                    <CalendarClock className="h-3 w-3" /> Sent emails use the app password for secure authentication.
                                </p>
                                <Button
                                    onClick={handleSend}
                                    disabled={sendEmail.isPending}
                                    className="rounded-xl shadow-lg shadow-primary/20 px-8 h-11 gap-2"
                                >
                                    {sendEmail.isPending ? "Sending..." : "Send Email"} <Send className="h-4 w-4" />
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Recipients Selection Section */}
                <div className="lg:col-span-12 xl:col-span-5 space-y-6">
                    <Card className="border-none shadow-xl shadow-black/5 rounded-2xl h-full flex flex-col overflow-hidden">
                        <CardHeader className="bg-secondary/30 border-b border-border/50 pb-6">
                            <div className="flex items-center justify-between mb-4">
                                <CardTitle className="font-serif text-lg flex items-center gap-2">
                                    <UsersIcon className="h-5 w-5 text-primary" /> Recipients
                                    <Badge variant="secondary" className="ml-2 rounded-full px-2">
                                        {selectedRecipientIds.length} Selected
                                    </Badge>
                                </CardTitle>
                            </div>

                            <div className="space-y-4">
                                <div className="relative">
                                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        placeholder="Search users..."
                                        value={search}
                                        onChange={e => setSearch(e.target.value)}
                                        className="pl-9 rounded-xl bg-background"
                                    />
                                </div>

                                <div className="flex flex-wrap gap-2 pt-1 border-t border-border/50 mt-2 pt-4">
                                    <div className="flex items-center gap-2 w-full mb-2">
                                        <span className="text-xs font-semibold text-muted-foreground whitespace-nowrap">Select:</span>
                                        <Button variant="outline" size="sm" onClick={() => selectRecipients("ALL")} className="text-[10px] rounded-full h-7 px-3 border-primary/20 hover:bg-primary/5">All</Button>
                                        <Button variant="outline" size="sm" onClick={() => selectRecipients("FACULTY")} className="text-[10px] rounded-full h-7 px-3 border-blue-200 hover:bg-blue-50 text-blue-700">Faculty</Button>
                                        <Button variant="outline" size="sm" onClick={() => selectRecipients("ADMIN")} className="text-[10px] rounded-full h-7 px-3 border-purple-200 hover:bg-purple-50 text-purple-700">Admins</Button>
                                        <Button variant="ghost" size="sm" onClick={() => setSelectedRecipientIds([])} className="text-[10px] rounded-full h-7 px-3 text-muted-foreground">Clear</Button>
                                    </div>

                                    <div className="flex items-center gap-2 w-full bg-orange-50/50 p-2 rounded-lg border border-orange-100">
                                        <span className="text-xs font-semibold text-orange-700 whitespace-nowrap">Pending for:</span>
                                        <Select value={pendingDeadlineId} onValueChange={setPendingDeadlineId}>
                                            <SelectTrigger className="h-7 text-[10px] rounded-md bg-white border-orange-200 w-full max-w-[180px]">
                                                <SelectValue placeholder="Select Deadline" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {deadlines.map(d => (
                                                    <SelectItem key={d.id} value={d.id.toString()} className="text-xs">
                                                        {d.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => selectRecipients("PENDING")}
                                            className="text-[10px] rounded-full h-7 px-4 bg-orange-500 text-white border-none hover:bg-orange-600 ml-auto"
                                        >
                                            Filter Pending
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="p-0 flex-1 overflow-y-auto max-h-[500px]">
                            <Table>
                                <TableHeader className="sticky top-0 bg-background z-10 border-b">
                                    <TableRow>
                                        <TableHead className="w-[50px]"></TableHead>
                                        <TableHead>User</TableHead>
                                        <TableHead>Role</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredRecipients.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={3} className="text-center py-8 text-muted-foreground italic">No users found</TableCell>
                                        </TableRow>
                                    ) : (
                                        filteredRecipients.map(user => (
                                            <TableRow key={user.id} className="hover:bg-muted/30 cursor-pointer" onClick={() => toggleRecipient(user.id)}>
                                                <TableCell onClick={(e) => e.stopPropagation()}>
                                                    <Checkbox
                                                        checked={selectedRecipientIds.includes(user.id)}
                                                        onCheckedChange={() => toggleRecipient(user.id)}
                                                        className="rounded-md"
                                                    />
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex flex-col">
                                                        <span className="font-medium text-sm">{user.name}</span>
                                                        <span className="text-xs text-muted-foreground">{user.email}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant={user.role === "ADMIN" ? "default" : "outline"} className="text-[10px] py-0 px-1.5 uppercase font-bold tracking-wider">
                                                        {user.role}
                                                    </Badge>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* Senders Management Modal */}
            <Dialog open={isSenderModalOpen} onOpenChange={setIsSenderModalOpen}>
                <DialogContent className="sm:max-w-[500px] rounded-2xl p-0 overflow-hidden">
                    <DialogHeader className="p-6 bg-primary/5 border-b border-primary/10">
                        <DialogTitle className="font-serif">Manage Email Senders</DialogTitle>
                    </DialogHeader>
                    <div className="p-6 space-y-6">
                        <form onSubmit={handleCreateOrUpdateSender} className="p-4 rounded-xl border border-primary/10 bg-primary/5 space-y-4">
                            <p className="text-sm font-semibold text-primary">{editingSender ? "Edit Sender" : "Add New Sender"}</p>
                            <div className="grid grid-cols-1 gap-4">
                                <div className="space-y-2">
                                    <Label>Email ID</Label>
                                    <Input
                                        required
                                        type="email"
                                        value={senderEmail}
                                        onChange={e => setSenderEmail(e.target.value)}
                                        placeholder="example@gmail.com"
                                        className="rounded-xl border-primary/10 bg-white"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>App Password</Label>
                                    <Input
                                        required
                                        type="password"
                                        value={senderPassword}
                                        onChange={e => setSenderPassword(e.target.value)}
                                        placeholder="16-character code"
                                        className="rounded-xl border-primary/10 bg-white"
                                    />
                                </div>
                            </div>
                            <div className="flex justify-end gap-2">
                                {editingSender && <Button type="button" variant="ghost" onClick={() => { setEditingSender(null); setSenderEmail(""); setSenderPassword(""); }} className="rounded-xl">Cancel</Button>}
                                <Button type="submit" disabled={createSender.isPending || updateSender.isPending} className="rounded-xl shadow-md">
                                    {editingSender ? "Update Sender" : "Add Sender"}
                                </Button>
                            </div>
                        </form>

                        <div className="space-y-3">
                            <p className="text-sm font-semibold">Registered Senders</p>
                            <div className="max-h-[200px] overflow-y-auto border rounded-xl">
                                <Table>
                                    <TableBody>
                                        {senders.length === 0 ? (
                                            <TableRow><TableCell className="text-center py-4 text-muted-foreground italic">No senders registered</TableCell></TableRow>
                                        ) : (
                                            senders.map(s => (
                                                <TableRow key={s.id}>
                                                    <TableCell className="text-sm">{s.email}</TableCell>
                                                    <TableCell className="text-right">
                                                        <div className="flex justify-end gap-1">
                                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={() => { setEditingSender(s); setSenderEmail(s.email); setSenderPassword(s.appPassword); }}>
                                                                <Edit2 className="h-4 w-4" />
                                                            </Button>
                                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => deleteSender.mutate(s.id)}>
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Default Template Management Modal */}
            <Dialog open={isDefaultModalOpen} onOpenChange={setIsDefaultModalOpen}>
                <DialogContent className="sm:max-w-[600px] rounded-2xl p-0 overflow-hidden">
                    <DialogHeader className="p-6 bg-primary/5 border-b border-primary/10">
                        <DialogTitle className="font-serif text-xl">Manage Email Defaults</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleUpdateDefaults} className="p-6 space-y-6">
                        <p className="text-sm text-muted-foreground">
                            Configure the default subject and body for reminder emails. You can use <strong>{"{{TIME_LEFT}}"}</strong> and <strong>{"{{DEADLINE_NAME}}"}</strong> as placeholders.
                        </p>

                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label className="font-semibold">Default Subject</Label>
                                <Input
                                    required
                                    value={defaultSubject}
                                    onChange={e => setDefaultSubject(e.target.value)}
                                    className="rounded-xl border-primary/10"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label className="font-semibold">Default Body Text</Label>
                                <Textarea
                                    required
                                    value={defaultBody}
                                    onChange={e => setDefaultBody(e.target.value)}
                                    className="rounded-xl min-h-[200px] border-primary/10"
                                />
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 pt-4 border-t">
                            <Button type="button" variant="ghost" onClick={() => setIsDefaultModalOpen(false)} className="rounded-xl px-6">Cancel</Button>
                            <Button type="submit" disabled={updateSetting.isPending} className="rounded-xl px-8 shadow-lg shadow-primary/10">
                                {updateSetting.isPending ? "Saving..." : "Save Defaults"}
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
