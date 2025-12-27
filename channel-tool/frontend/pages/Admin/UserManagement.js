import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const UserManagement = ({ user }) => {
    const [users, setUsers] = useState([]);
    const navigate = useNavigate();

    useEffect(() => {
        if (user?.role !== "admin") {
            navigate("/channels");
            return;
        }
        fetchUsers();
    }, [user]);

    const fetchUsers = async () => {
        const res = await axios.get("/users");
        setUsers(res.data);
    };

    const deleteUser = async (id, rev) => {
        if (window.confirm("Are you sure you want to delete this user?")) {
            try {
                await axios.delete(`/admin/users/${id}`, {
                    data: {
                        rev,
                        user: { role: user.role }
                    }
                });
                fetchUsers();
            } catch (err) {
                alert("Delete failed: " + err.response?.data?.error || err.message);
            }
        }
    };

    return (
        <div style={{ padding: "20px" }}>
            <h2>User Management</h2>
            <table border="1" cellPadding="10">
                <thead>
                <tr>
                    <th>Name</th>
                    <th>Username</th>
                    <th>Role</th>
                    <th>Action</th>
                </tr>
                </thead>
                <tbody>
                {users.map(u => (
                    <tr key={u._id}>
                        <td>{u.name}</td>
                        <td>{u.username}</td>
                        <td>{u.role}</td>
                        <td>
                            {u.username !== "admin" ? (
                                <button style={{ color: "red" }} onClick={() => deleteUser(u._id, u._rev)}>
                                    Delete
                                </button>
                            ) : (
                                "Protected"
                            )}
                        </td>
                    </tr>
                ))}
                </tbody>
            </table>
        </div>
    );
};

export default UserManagement;
