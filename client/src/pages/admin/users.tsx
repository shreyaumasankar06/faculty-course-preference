import { useState } from "react";
import { useUsers, useCreateUser, useUpdateUser, useDeleteUser } from "@/hooks/use-api";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Users, Plus, Search, Filter, ArrowUpDown, Edit2, Trash2, Eye, EyeOff, Shield, UserCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { type User } from "@shared/schema";

export default function AdminUsers() {
    const { data: users = [], isLoading } = useUsers();
    const { toast } = useToast();
    const createUser = useCreateUser();
    const updateUser = useUpdateUser();
    const deleteUser = useDeleteUser();

    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState("ALL");
    const [sortBy, setSortBy] = useState("NAME_ASC");

    // Create User State
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [newName, setNewName] = useState("");
    const [newEmail, setNewEmail] = useState("");
    const [newRole, setNewRole] = useState("FACULTY");
    const [newPassword, setNewPassword] = useState("");
    const [showNewPassword, setShowNewPassword] = useState(false);

    // Edit User State
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [editName, setEditName] = useState("");
    const [editEmail, setEditEmail] = useState("");
    const [editRole, setEditRole] = useState("");
    const [editPassword, setEditPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showEditPassword, setShowEditPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [adminPasswordEdit, setAdminPasswordEdit] = useState("");
    const [showAdminPasswordEdit, setShowAdminPasswordEdit] = useState(false);
    const [isVerifyingUpdate, setIsVerifyingUpdate] = useState(false);

    // Delete User State
    const [deletingUser, setDeletingUser] = useState<User | null>(null);
    const [adminPasswordDelete, setAdminPasswordDelete] = useState("");
    const [showAdminPasswordDelete, setShowAdminPasswordDelete] = useState(false);

    // Filter and Sort Logic
    const filteredUsers = users.filter((u) => {
        const matchesSearch =
            u.name.toLowerCase().includes(search.toLowerCase()) ||
            u.email.toLowerCase().includes(search.toLowerCase());
        const matchesRole = roleFilter === "ALL" || u.role === roleFilter;
        return matchesSearch && matchesRole;
    }).sort((a, b) => {
        if (sortBy === "NAME_ASC") return a.name.localeCompare(b.name);
        if (sortBy === "NAME_DESC") return b.name.localeCompare(a.name);
        if (sortBy === "NEWEST") return b.id - a.id;
        if (sortBy === "OLDEST") return a.id - b.id;
        return 0;
    });

    const handleCreateUser = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newEmail.endsWith("@psgtech.ac.in")) return;

        createUser.mutate({
            name: newName,
            email: newEmail,
            role: newRole,
            password: newPassword
        }, {
            onSuccess: () => {
                setIsAddOpen(false);
                setNewName("");
                setNewEmail("");
                setNewPassword("");
                setShowNewPassword(false);
            }
        });
    };

    const handleUpdateUser = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        if (!editingUser) return;

        if (editPassword && editPassword !== confirmPassword) {
            toast({
                title: "Error",
                description: "Passwords do not match",
                variant: "destructive"
            });
            return;
        }

        // Open verification dialog rather than submitting immediately
        setIsVerifyingUpdate(true);
    };

    const confirmUpdateUser = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingUser || !adminPasswordEdit) return;

        const data: any = {
            name: editName,
            email: editEmail,
            role: editRole,
            adminPassword: adminPasswordEdit
        };

        if (editPassword) {
            data.password = editPassword;
        }

        updateUser.mutate({
            id: editingUser.id,
            data
        }, {
            onSuccess: () => {
                setEditingUser(null);
                setAdminPasswordEdit("");
                setIsVerifyingUpdate(false);
                setConfirmPassword("");
            }
        });
    };

    const handleDeleteUser = (e: React.FormEvent) => {
        e.preventDefault();
        if (!deletingUser) return;

        deleteUser.mutate({
            id: deletingUser.id,
            adminPassword: adminPasswordDelete
        }, {
            onSuccess: () => {
                setDeletingUser(null);
                setAdminPasswordDelete("");
                setShowAdminPasswordDelete(false);
            }
        });
    };

    const openEdit = (user: User) => {
        setEditingUser(user);
        setEditName(user.name);
        setEditEmail(user.email);
        setEditRole(user.role);
        setEditPassword("");
        setConfirmPassword("");
        setAdminPasswordEdit("");
        setIsVerifyingUpdate(false);
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-serif font-bold text-foreground">User Management</h2>
                    <p className="text-muted-foreground mt-1">Manage portal administrators and faculty accounts</p>
                </div>
                <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
                    <DialogTrigger asChild>
                        <Button className="rounded-xl shadow-lg shadow-primary/20 gap-2">
                            <Plus className="h-4 w-4" /> Add New User
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[450px] rounded-2xl">
                        <DialogHeader>
                            <DialogTitle className="font-serif">Create New Account</DialogTitle>
                            <CardDescription>Enter details for the new user. Role determines access level.</CardDescription>
                        </DialogHeader>
                        <form onSubmit={handleCreateUser} className="space-y-4 pt-4">
                            <div className="space-y-2">
                                <Label htmlFor="newName">Full Name</Label>
                                <Input id="newName" value={newName} onChange={e => setNewName(e.target.value)} required placeholder="e.g. John Doe" className="rounded-xl" />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="newEmail">Email Address (@psgtech.ac.in)</Label>
                                <Input
                                    id="newEmail"
                                    type="email"
                                    value={newEmail}
                                    onChange={e => setNewEmail(e.target.value)}
                                    required
                                    placeholder="name@psgtech.ac.in"
                                    className="rounded-xl"
                                    pattern=".*@psgtech\.ac\.in$"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="newRole">Role</Label>
                                <Select value={newRole} onValueChange={setNewRole}>
                                    <SelectTrigger className="rounded-xl">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="FACULTY">Faculty</SelectItem>
                                        <SelectItem value="ADMIN">Admin</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="newPassword">Initial Password</Label>
                                <div className="relative">
                                    <Input
                                        id="newPassword"
                                        type={showNewPassword ? "text" : "password"}
                                        value={newPassword}
                                        onChange={e => setNewPassword(e.target.value)}
                                        required
                                        minLength={6}
                                        placeholder="Min 6 characters"
                                        className="rounded-xl pr-10"
                                    />
                                    <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground">
                                        {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                    </button>
                                </div>
                            </div>
                            <Button type="submit" className="w-full rounded-xl mt-4" disabled={createUser.isPending}>
                                Create Account
                            </Button>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>

            <Card className="border-none shadow-xl shadow-black/5 rounded-2xl bg-card overflow-hidden">
                <CardHeader className="bg-secondary/30 border-b border-border/50 pb-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search by name or email..."
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                className="pl-9 rounded-xl bg-background border-border/50"
                            />
                        </div>
                        <div className="flex gap-2">
                            <div className="relative flex-1">
                                <Filter className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Select value={roleFilter} onValueChange={setRoleFilter}>
                                    <SelectTrigger className="pl-9 rounded-xl bg-background border-border/50">
                                        <SelectValue placeholder="All Roles" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="ALL">All Roles</SelectItem>
                                        <SelectItem value="FACULTY">Faculty Only</SelectItem>
                                        <SelectItem value="ADMIN">Admins Only</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="relative">
                            <ArrowUpDown className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Select value={sortBy} onValueChange={setSortBy}>
                                <SelectTrigger className="pl-9 rounded-xl bg-background border-border/50">
                                    <SelectValue placeholder="Sort By" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="NAME_ASC">Name (A-Z)</SelectItem>
                                    <SelectItem value="NAME_DESC">Name (Z-A)</SelectItem>
                                    <SelectItem value="NEWEST">Recently Added</SelectItem>
                                    <SelectItem value="OLDEST">Oldest First</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow className="bg-muted/30 hover:bg-muted/30">
                                    <TableHead>User</TableHead>
                                    <TableHead>Role</TableHead>
                                    <TableHead>Joined</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading ? (
                                    <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">Loading users...</TableCell></TableRow>
                                ) : filteredUsers.length === 0 ? (
                                    <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">No users found matching your criteria.</TableCell></TableRow>
                                ) : (
                                    filteredUsers.map((user) => (
                                        <TableRow key={user.id} className="group hover:bg-muted/20 transition-colors">
                                            <TableCell>
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                                                        {user.role === 'ADMIN' ? <Shield className="h-5 w-5" /> : <UserCircle className="h-5 w-5" />}
                                                    </div>
                                                    <div>
                                                        <div className="font-semibold">{user.name}</div>
                                                        <div className="text-sm text-muted-foreground">{user.email}</div>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={user.role === 'ADMIN' ? 'default' : 'outline'} className="rounded-md px-2 py-0">
                                                    {user.role}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-muted-foreground text-sm">
                                                {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex justify-end gap-2 transition-opacity">
                                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={() => openEdit(user)}>
                                                        <Edit2 className="h-4 w-4" />
                                                    </Button>
                                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => setDeletingUser(user)}>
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
                </CardContent>
            </Card>

            {/* Edit User Dialog */}
            <Dialog open={!!editingUser} onOpenChange={(open) => !open && setEditingUser(null)}>
                <DialogContent className="sm:max-w-[450px] rounded-2xl">
                    <DialogHeader>
                        <DialogTitle className="font-serif">Edit User Account</DialogTitle>
                        <CardDescription>Modify user details or reset password.</CardDescription>
                    </DialogHeader>
                    <form onSubmit={handleUpdateUser} className="space-y-4 pt-4">
                        <div className="space-y-2">
                            <Label htmlFor="editName">Full Name</Label>
                            <Input id="editName" value={editName} onChange={e => setEditName(e.target.value)} required className="rounded-xl" />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="editEmail">Email Address</Label>
                            <Input
                                id="editEmail"
                                type="email"
                                value={editEmail}
                                onChange={e => setEditEmail(e.target.value)}
                                required
                                placeholder="name@psgtech.ac.in"
                                className="rounded-xl"
                                pattern=".*@psgtech\.ac\.in$"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="editRole">Role</Label>
                            <Select value={editRole} onValueChange={setEditRole}>
                                <SelectTrigger className="rounded-xl">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="FACULTY">Faculty</SelectItem>
                                    <SelectItem value="ADMIN">Admin</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="p-4 rounded-xl bg-muted/30 space-y-3">
                            <Label className="text-sm font-bold text-primary">Security Updates</Label>
                            <div className="space-y-2">
                                <Label htmlFor="editPassword">New Password (Optional)</Label>
                                <div className="relative">
                                    <Input
                                        id="editPassword"
                                        type={showEditPassword ? "text" : "password"}
                                        value={editPassword}
                                        onChange={e => setEditPassword(e.target.value)}
                                        placeholder="Leave blank to keep current"
                                        className="rounded-xl pr-10"
                                    />
                                    <button type="button" onClick={() => setShowEditPassword(!showEditPassword)} className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground">
                                        {showEditPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="confirmPassword">Confirm New Password (optional)</Label>
                            <div className="relative">
                                <Input
                                    id="confirmPassword"
                                    type={showConfirmPassword ? "text" : "password"}
                                    value={confirmPassword}
                                    onChange={e => setConfirmPassword(e.target.value)}
                                    className="rounded-xl pr-10"
                                    placeholder="Leave blank to keep current"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                    className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground transition-colors"
                                >
                                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 mt-4">
                            <Button type="button" variant="outline" onClick={() => setEditingUser(null)} className="rounded-xl">Cancel</Button>
                            <Button type="submit" className="rounded-xl shadow-md shadow-primary/20 hover:-translate-y-0.5 transition-transform" disabled={updateUser.isPending}>
                                Save Changes
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Verification Dialog */}
            <Dialog open={isVerifyingUpdate} onOpenChange={(open) => !open && setIsVerifyingUpdate(false)}>
                <DialogContent className="sm:max-w-[400px] rounded-2xl">
                    <DialogHeader>
                        <DialogTitle className="font-serif">Confirm Administrator Password</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={confirmUpdateUser} className="space-y-4 pt-2">
                        <p className="text-sm text-muted-foreground">
                            You are about to update the account for <strong>{editingUser?.name}</strong>.
                            Please enter your administrator password to confirm these changes.
                        </p>
                        <div className="space-y-2">
                            <Label htmlFor="adminPasswordConfirm">Admin Password</Label>
                            <div className="relative">
                                <Input
                                    id="adminPasswordConfirm"
                                    type={showAdminPasswordEdit ? "text" : "password"}
                                    required
                                    value={adminPasswordEdit}
                                    onChange={e => setAdminPasswordEdit(e.target.value)}
                                    className="rounded-xl pr-10"
                                    placeholder="Enter password"
                                    autoFocus
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowAdminPasswordEdit(!showAdminPasswordEdit)}
                                    className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground transition-colors"
                                >
                                    {showAdminPasswordEdit ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3 mt-4">
                            <Button type="button" variant="outline" onClick={() => setIsVerifyingUpdate(false)} className="rounded-xl">Cancel</Button>
                            <Button type="submit" className="rounded-xl shadow-md shadow-primary/20 hover:-translate-y-0.5 transition-transform" disabled={updateUser.isPending}>
                                {updateUser.isPending ? "Updating..." : "Confirm Update"}
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Delete User Dialog */}
            <Dialog open={!!deletingUser} onOpenChange={(open) => !open && setDeletingUser(null)}>
                <DialogContent className="sm:max-w-[400px] rounded-2xl">
                    <DialogHeader>
                        <DialogTitle className="font-serif text-destructive">Delete User Account</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleDeleteUser} className="space-y-4 pt-2">
                        <p className="text-sm text-muted-foreground">
                            Are you sure you want to delete <strong>{deletingUser?.name}</strong>? This action cannot be undone.
                            The user will lose all access immediately.
                        </p>
                        <div className="space-y-2">
                            <Label htmlFor="adminPassDel">Admin Password Verification</Label>
                            <div className="relative">
                                <Input
                                    id="adminPassDel"
                                    type={showAdminPasswordDelete ? "text" : "password"}
                                    value={adminPasswordDelete}
                                    onChange={e => setAdminPasswordDelete(e.target.value)}
                                    required
                                    placeholder="Confirm your admin password"
                                    className="rounded-xl pr-10"
                                    autoFocus
                                />
                                <button type="button" onClick={() => setShowAdminPasswordDelete(!showAdminPasswordDelete)} className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground">
                                    {showAdminPasswordDelete ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3 mt-4">
                            <Button type="button" variant="outline" onClick={() => setDeletingUser(null)} className="rounded-xl">Cancel</Button>
                            <Button type="submit" variant="destructive" className="rounded-xl" disabled={deleteUser.isPending}>
                                Confirm Delete
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
