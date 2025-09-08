import { useState } from 'react';
import Head from 'next/head';

interface User {
  firstName: string;
  lastName: string;
  role: string;
  email: string;
}

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();
      
      if (data.success) {
        setUser(data.data.user);
        setToken(data.data.token);
        localStorage.setItem('token', data.data.token);
      } else {
        alert(data.message);
      }
    } catch (error) {
      console.error('Login error:', error);
      alert('Login failed');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    const userData = {
      email: formData.get('email') as string,
      password: formData.get('password') as string,
      role: formData.get('role') as string,
      firstName: formData.get('firstName') as string,
      lastName: formData.get('lastName') as string,
    };

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      });

      const data = await response.json();
      
      if (data.success) {
        setUser(data.data.user);
        setToken(data.data.token);
        localStorage.setItem('token', data.data.token);
      } else {
        alert(data.message);
      }
    } catch (error) {
      console.error('Registration error:', error);
      alert('Registration failed');
    }
  };

  const testAPI = async (endpoint: string) => {
    try {
      const response = await fetch(endpoint, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();
      console.log(`${endpoint}:`, data);
      alert(`API Response: ${JSON.stringify(data, null, 2)}`);
    } catch (error) {
      console.error('API test error:', error);
      alert('API test failed');
    }
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <Head>
        <title>AI Timetable Generator API</title>
      </Head>

      <h1>AI Timetable Generator API</h1>
      
      {!user ? (
        <div style={{ display: 'flex', gap: '20px' }}>
          <div style={{ flex: 1 }}>
            <h2>Login</h2>
            <form onSubmit={handleLogin}>
              <div style={{ marginBottom: '10px' }}>
                <input
                  type="email"
                  name="email"
                  placeholder="Email"
                  required
                  style={{ width: '100%', padding: '8px' }}
                />
              </div>
              <div style={{ marginBottom: '10px' }}>
                <input
                  type="password"
                  name="password"
                  placeholder="Password"
                  required
                  style={{ width: '100%', padding: '8px' }}
                />
              </div>
              <button type="submit" style={{ padding: '10px 20px', backgroundColor: '#007bff', color: 'white', border: 'none', borderRadius: '4px' }}>
                Login
              </button>
            </form>
          </div>

          <div style={{ flex: 1 }}>
            <h2>Register</h2>
            <form onSubmit={handleRegister}>
              <div style={{ marginBottom: '10px' }}>
                <input
                  type="email"
                  name="email"
                  placeholder="Email"
                  required
                  style={{ width: '100%', padding: '8px' }}
                />
              </div>
              <div style={{ marginBottom: '10px' }}>
                <input
                  type="password"
                  name="password"
                  placeholder="Password"
                  required
                  style={{ width: '100%', padding: '8px' }}
                />
              </div>
              <div style={{ marginBottom: '10px' }}>
                <select name="role" required style={{ width: '100%', padding: '8px' }}>
                  <option value="">Select Role</option>
                  <option value="admin">Admin</option>
                  <option value="faculty">Faculty</option>
                  <option value="student">Student</option>
                </select>
              </div>
              <div style={{ marginBottom: '10px' }}>
                <input
                  type="text"
                  name="firstName"
                  placeholder="First Name"
                  required
                  style={{ width: '100%', padding: '8px' }}
                />
              </div>
              <div style={{ marginBottom: '10px' }}>
                <input
                  type="text"
                  name="lastName"
                  placeholder="Last Name"
                  required
                  style={{ width: '100%', padding: '8px' }}
                />
              </div>
              <button type="submit" style={{ padding: '10px 20px', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: '4px' }}>
                Register
              </button>
            </form>
          </div>
        </div>
      ) : (
        <div>
          <h2>Welcome, {user.firstName} {user.lastName} ({user.role})</h2>
          <button 
            onClick={() => {
              setUser(null);
              setToken('');
              localStorage.removeItem('token');
            }}
            style={{ padding: '10px 20px', backgroundColor: '#dc3545', color: 'white', border: 'none', borderRadius: '4px', marginBottom: '20px' }}
          >
            Logout
          </button>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
            <div>
              <h3>Authentication APIs</h3>
              <button onClick={() => testAPI('/api/auth/profile')} style={{ margin: '5px', padding: '8px 16px' }}>
                Get Profile
              </button>
            </div>

            <div>
              <h3>Data Management APIs</h3>
              <button onClick={() => testAPI('/api/students')} style={{ margin: '5px', padding: '8px 16px' }}>
                Get Students
              </button>
              <button onClick={() => testAPI('/api/faculty')} style={{ margin: '5px', padding: '8px 16px' }}>
                Get Faculty
              </button>
              <button onClick={() => testAPI('/api/courses')} style={{ margin: '5px', padding: '8px 16px' }}>
                Get Courses
              </button>
              <button onClick={() => testAPI('/api/rooms')} style={{ margin: '5px', padding: '8px 16px' }}>
                Get Rooms
              </button>
              <button onClick={() => testAPI('/api/timeslots')} style={{ margin: '5px', padding: '8px 16px' }}>
                Get Timeslots
              </button>
            </div>

            <div>
              <h3>Timetable APIs</h3>
              <button onClick={() => testAPI('/api/timetable')} style={{ margin: '5px', padding: '8px 16px' }}>
                Get Timetables
              </button>
            </div>

            <div>
              <h3>Dashboard APIs</h3>
              <button onClick={() => testAPI('/api/dashboard/summary')} style={{ margin: '5px', padding: '8px 16px' }}>
                Dashboard Summary
              </button>
              <button onClick={() => testAPI('/api/dashboard/utilization')} style={{ margin: '5px', padding: '8px 16px' }}>
                Utilization Report
              </button>
            </div>

            <div>
              <h3>Simulation APIs</h3>
              <button onClick={() => testAPI('/api/scenarios')} style={{ margin: '5px', padding: '8px 16px' }}>
                List Scenarios
              </button>
            </div>

            <div>
              <h3>User Management APIs</h3>
              <button onClick={() => testAPI('/api/users')} style={{ margin: '5px', padding: '8px 16px' }}>
                List Users
              </button>
              <button onClick={() => testAPI('/api/roles')} style={{ margin: '5px', padding: '8px 16px' }}>
                List Roles
              </button>
            </div>

            <div>
              <h3>System Integration APIs</h3>
              <button onClick={() => testAPI('/api/sync/academic-mgmt-system')} style={{ margin: '5px', padding: '8px 16px' }}>
                Academic System Sync
              </button>
            </div>
          </div>

          <div style={{ marginTop: '20px', padding: '20px', backgroundColor: '#f8f9fa', borderRadius: '4px' }}>
            <h3>API Documentation</h3>
            <p>This is a complete AI-based Timetable Generator API built with Next.js and MongoDB.</p>
            <p><strong>Features:</strong></p>
            <ul>
              <li>Authentication & User Management (Admin, Faculty, Student roles)</li>
              <li>Data Management (Students, Faculty, Courses, Rooms, Timeslots)</li>
              <li>CSV/Excel Upload functionality</li>
              <li>AI-based Timetable Generation</li>
              <li>PDF/Excel Export</li>
              <li>Simulation & What-if scenarios</li>
              <li>Dashboard & Analytics</li>
            </ul>
            <p><strong>Database:</strong> MongoDB Atlas</p>
            <p><strong>Authentication:</strong> JWT-based</p>
            <p><strong>Export Formats:</strong> PDF, Excel</p>
          </div>
        </div>
      )}
    </div>
  );
}
