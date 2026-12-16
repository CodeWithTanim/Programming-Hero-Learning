import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { MongoClient, ObjectId } from 'mongodb';
import Stripe from 'stripe';

const app = express();
const PORT = process.env.PORT || 5000;

// middleware
app.use(express.json());
app.use(cors());

// mongobd
const client = new MongoClient(`mongodb://${process.env.MONGODB_USER}:${process.env.MONGODB_PASS}@ac-kkmkuw6-shard-00-00.3umsmo6.mongodb.net:27017,ac-kkmkuw6-shard-00-01.3umsmo6.mongodb.net:27017,ac-kkmkuw6-shard-00-02.3umsmo6.mongodb.net:27017/?ssl=true&replicaSet=atlas-34ki4c-shard-0&authSource=admin`);

const myLogger = (req, res, next) => {
    console.log('Now hitting api', req.url, req.query)
    next();
}
app.use(myLogger);

export async function connectToMongoDB() {
    try {
        await client.connect();
        console.log("You successfully connected to MongoDB!");
        return client;
    } catch (err) {
        console.dir(err);
    }
}

const connectedClient = await connectToMongoDB();
const database = connectedClient.db(`${process.env.MONGODB_DBNAME}`);
const users = database.collection(`${process.env.MONGODB_DB_USER_COLLECTION}`);
const jobs = database.collection(`${process.env.MONGODB_DB_JOBS_COLLECTION}`);
const applications = database.collection(
    process.env.MONGODB_DB_APPLICATIONS_COLLECTION || 'applications'
);
const payments = database.collection(
    process.env.MONGODB_DB_PAYMENTS_COLLECTION || 'payments'
);
const sessions = database.collection('session');

// Initialize Stripe and support both retrieve/retrive and sessions/session
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
if (stripe.checkout && !stripe.checkout.session) {
    stripe.checkout.session = {
        retrive: (id, options) => stripe.checkout.sessions.retrieve(id, options),
        retrieve: (id, options) => stripe.checkout.sessions.retrieve(id, options),
    };
}
if (stripe.checkout?.sessions && !stripe.checkout.sessions.retrive) {
    stripe.checkout.sessions.retrive = (id, options) => stripe.checkout.sessions.retrieve(id, options);
}

// Wrapper on users.updateOne to ensure compatibility with 3-arg call conventions
const originalUsersUpdateOne = users.updateOne.bind(users);
users.updateOne = function (filter, updateOrQuery, possibleUpdate, ...rest) {
    if (possibleUpdate && possibleUpdate.$set && !updateOrQuery.$set) {
        return originalUsersUpdateOne(filter, possibleUpdate, ...rest);
    }
    return originalUsersUpdateOne(filter, updateOrQuery, possibleUpdate, ...rest);
};



// App
app.get('/', (req, res) => {
    res.send('hire loop is looping...')
})

const verifyToken = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
        res.status(401).send({ message: 'Unauthorized' })
        return;
    }
    const token = authHeader.split(' ')[1];
    if (!token) {
        res.status(401).send({ message: 'Unauthorized' })
        return;
    }
    const query = { token };
    const session = await sessions.findOne(query);
    if (!session) {
        res.status(401).send({ message: 'Unauthorized' })
        return;
    }
    const userId = session.userId;
    const userQuery = { _id: new ObjectId(userId) };
    const user = await users.findOne(userQuery);
    if (!user) {
        res.status(401).send({ message: 'Unauthorized' })
        return;
    }
    req.user = user;
    next();
}

// Must call this middleware after verifyToken
const verifySeeker = async (req, res, next) => {
    if (req.user.role !== 'seeker') {
        res.status(403).send({ message: 'Forbidden' })
        return;
    }
    next();
}

const verifyRecruiter = (req, res, next) => {
    if (req.user.role !== 'recruiter') {
        res.status(403).send({ message: 'Forbidden' });
        return;
    }
    next();
}

const verifyAdmin = (req, res, next) => {
    if (req.user.role !== 'admin') {
        res.status(403).send({message: 'Forbidden'})
        return;
    }
    next();
};

const verifyRecruiterOrAdmin = (req, res, next) => {
    const role = String(req.user?.role || '').toLowerCase();
    if (role !== 'recruiter' && role !== 'recuiter' && role !== 'admin') {
        return res.status(403).send({ message: 'Forbidden: Recruiter or Admin access required' });
    }
    next();
};

// Users Related Apis

// USER API: http://localhost:5000/users
app.get('/users', verifyToken, verifyAdmin, async (req, res) => {
    const cursor = users.find({})
    const result = await cursor.toArray()
    res.send(result)
})

app.get('/users/:id/premium', async (req, res) => {
    try {
        const id = req.params.id;
        if (!id || id === 'undefined' || id === 'null') {
            return res.send({ success: false, premium: false, isPremium: false, message: 'Invalid User ID' });
        }
        const query = ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { _id: id };
        const result = await users.findOne(query, { projection: { premium: 1, isPremium: 1, email: 1 } });
        const isUserPremium = Boolean(result?.premium || result?.isPremium);
        res.send({ success: true, premium: isUserPremium, isPremium: isUserPremium, result });
    } catch (err) {
        console.error("Error in /users/:id/premium:", err);
        res.status(500).send({ success: false, premium: false, isPremium: false, error: err.message });
    }
});

// GET single user profile
app.get('/users/:id', async (req, res) => {
    try {
        const id = req.params.id;
        if (!id || id === 'undefined' || id === 'null') {
            return res.status(400).send({ success: false, message: 'Invalid User ID' });
        }
        const query = ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { _id: id };
        const user = await users.findOne(query);
        if (!user) {
            return res.status(404).send({ success: false, message: 'User not found' });
        }
        res.send({ success: true, user });
    } catch (err) {
        console.error("Error in GET /users/:id:", err);
        res.status(500).send({ success: false, error: err.message });
    }
});

// PATCH update user profile / professional details (authenticated user or admin; role/status admin-only)
app.patch('/users/:id', verifyToken, async (req, res) => {
    try {
        const id = req.params.id;
        if (!id || id === 'undefined' || id === 'null') {
            return res.status(400).send({ success: false, message: 'Invalid User ID' });
        }

        const callerRole = String(req.user?.role || '').toLowerCase();
        const isAdmin = callerRole === 'admin';
        const isSelf = req.user?._id?.toString() === id;

        if (!isAdmin && !isSelf) {
            return res.status(403).send({ success: false, message: 'Forbidden: Cannot update another user' });
        }

        const query = ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { _id: id };
        const { name, image, headline, bio, skills, resume, company, companyWebsite, industry, companySize, location, companyBio, companyLogo, role, status } = req.body;
        const updatedFields = {};
        if (name !== undefined) updatedFields.name = name;
        if (image !== undefined) updatedFields.image = image;
        if (headline !== undefined) updatedFields.headline = headline;
        if (bio !== undefined) updatedFields.bio = bio;
        if (skills !== undefined) updatedFields.skills = skills;
        if (resume !== undefined) updatedFields.resume = resume;
        if (company !== undefined) updatedFields.company = company;
        if (companyWebsite !== undefined) updatedFields.companyWebsite = companyWebsite;
        if (industry !== undefined) updatedFields.industry = industry;
        if (companySize !== undefined) updatedFields.companySize = companySize;
        if (location !== undefined) updatedFields.location = location;
        if (companyBio !== undefined) updatedFields.companyBio = companyBio;
        if (companyLogo !== undefined) updatedFields.companyLogo = companyLogo;
        if (role !== undefined) {
            if (!isAdmin) {
                return res.status(403).send({ success: false, message: 'Forbidden: Only admins can change user roles' });
            }
            const normalizedRole = String(role).toLowerCase();
            if (!["seeker", "recruiter", "admin"].includes(normalizedRole)) {
                return res.status(400).send({ success: false, message: "Invalid role. Must be seeker, recruiter, or admin." });
            }
            updatedFields.role = normalizedRole;
        }
        if (status !== undefined) {
            if (!isAdmin) {
                return res.status(403).send({ success: false, message: 'Forbidden: Only admins can change account status' });
            }
            updatedFields.status = status;
        }
        updatedFields.updatedAt = new Date();

        const result = await users.updateOne(query, { $set: updatedFields });
        if (result.matchedCount === 0) {
            return res.status(404).send({ success: false, message: 'User not found' });
        }
        res.send({ success: true, result });
    } catch (err) {
        console.error("Error in PATCH /users/:id:", err);
        res.status(500).send({ success: false, error: err.message });
    }
});

// PATCH update user role (Admin only)
app.patch('/users/:id/role', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const id = req.params.id;
        if (!id || id === 'undefined' || id === 'null') {
            return res.status(400).send({ success: false, message: 'Invalid User ID' });
        }
        const normalizedRole = String(req.body?.role || '').toLowerCase();
        if (!["seeker", "recruiter", "admin"].includes(normalizedRole)) {
            return res.status(400).send({ success: false, message: "Invalid role. Must be seeker, recruiter, or admin." });
        }
        const query = ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { _id: id };
        const result = await users.updateOne(query, {
            $set: { role: normalizedRole, updatedAt: new Date() },
        });
        if (result.matchedCount === 0) {
            return res.status(404).send({ success: false, message: 'User not found' });
        }
        res.send({ success: true, result });
    } catch (err) {
        console.error("Error in PATCH /users/:id/role:", err);
        res.status(500).send({ success: false, error: err.message });
    }
});

// DELETE user by ID (Admin)
app.delete('/users/:id', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const id = req.params.id;
        if (!id || id === 'undefined' || id === 'null') {
            return res.status(400).send({ success: false, message: 'Invalid User ID' });
        }
        const query = ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { _id: id };
        const result = await users.deleteOne(query);
        if (result.deletedCount === 0) {
            return res.status(404).send({ success: false, message: 'User not found' });
        }
        res.send({ success: true, result });
    } catch (err) {
        console.error("Error in DELETE /users/:id:", err);
        res.status(500).send({ success: false, error: err.message });
    }
});

// JOBS API: http://localhost:5000/jobs
app.get('/jobs', async (req, res) => {
    try {
        const { email, jobType, type, isRemote, category, status, search, q, sort, ids } = req.query;
        const query = {};

        // Filter by list of IDs (e.g. for saved jobs)
        if (ids) {
            const idList = ids.split(',').map(s => s.trim()).filter(Boolean);
            if (idList.length === 0) {
                return res.send([]);
            }
            const objectIds = idList.filter(id => ObjectId.isValid(id)).map(id => new ObjectId(id));
            const stringIds = idList.filter(id => !ObjectId.isValid(id));
            query._id = { $in: [...objectIds, ...stringIds] };
        }

        // Filter by recruiter email
        if (email) {
            query.postedBy = email;
        }

        // Filter by job type (Full-time, Part-time, Contract, Internship)
        const selectedType = jobType || type;
        if (selectedType && selectedType.toLowerCase() !== 'all') {
            query.type = { $regex: new RegExp(`^${selectedType.trim()}$`, 'i') };
        }

        // Filter by remote status
        if (isRemote !== undefined) {
            const isRemoteBool = isRemote === 'true' || isRemote === true;
            query.isRemote = isRemoteBool;
        }

        // Filter by category
        if (category && category.toLowerCase() !== 'all') {
            query.category = { $regex: new RegExp(`^${category.trim()}$`, 'i') };
        }

        // Filter by status (Active, Closed, Expired, etc.)
        if (status && status.toLowerCase() !== 'all') {
            query.status = { $regex: new RegExp(`^${status.trim()}$`, 'i') };
        }

        // Search in title, company, category, location
        const searchTerm = search || q;
        if (searchTerm && searchTerm.trim()) {
            const regex = { $regex: searchTerm.trim(), $options: 'i' };
            query.$or = [
                { title: regex },
                { company: regex },
                { category: regex },
                { location: regex }
            ];
        }

        // Sort order
        let sortOption = { createdAt: -1 };
        if (sort === 'highest-salary' || sort === 'salary') {
            sortOption = { maxSalary: -1 };
        } else if (sort === 'oldest') {
            sortOption = { createdAt: 1 };
        } else if (sort === 'relevant') {
            sortOption = { title: 1 };
        }

        const cursor = jobs.find(query).sort(sortOption);
        const result = await cursor.toArray();
        res.send(result);
    } catch (err) {
        res.status(500).send({ error: err.message });
    }
})

app.get('/jobs/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const query = ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { _id: id };
        const result = await jobs.findOne(query);
        if (!result) {
            return res.status(404).send({ error: "Job not found" });
        }
        res.send(result);
    } catch (err) {
        res.status(500).send({ error: err.message });
    }
})

app.post('/jobs', verifyToken, verifyRecruiterOrAdmin, async (req, res) => {
    try {
        const jobData = {
            ...req.body,
            recruiterId: req.body?.recruiterId || req.user._id.toString(),
            postedBy: req.body?.postedBy || req.user.email,
        };

        // Enforce maximum active job posts limit (Growth Plan: max 10 active jobs)
        if (jobData.postedBy && (jobData.status === "Active" || !jobData.status)) {
            const activeCount = await jobs.countDocuments({
                postedBy: jobData.postedBy,
                status: "Active"
            });
            if (activeCount >= 10) {
                return res.status(403).send({
                    error: "Plan limit reached: You have reached the maximum limit of 10 active job posts. Please close or delete an existing job before posting a new one."
                });
            }
        }

        const result = await jobs.insertOne(jobData);
        res.status(201).send(result);
    } catch (err) {
        res.status(500).send({ error: err.message });
    }
})

app.patch('/jobs/:id', verifyToken, verifyRecruiterOrAdmin, async (req, res) => {
    try {
        const id = req.params.id;
        const query = ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { _id: id };
        const { _id, ...updateData } = req.body;

        const existingJob = await jobs.findOne(query);
        if (!existingJob) {
            return res.status(404).send({ error: "Job not found" });
        }

        const role = String(req.user?.role || '').toLowerCase();
        if (role !== 'admin') {
            const isOwner =
                existingJob.recruiterId === req.user._id.toString() ||
                existingJob.postedBy === req.user.email;
            if (!isOwner) {
                return res.status(403).send({ message: 'Forbidden: You can only update your own jobs' });
            }
        }

        // If attempting to reactivate a job, verify active count limit
        if (updateData.status === "Active") {
            if (existingJob.postedBy && existingJob.status !== "Active") {
                const activeCount = await jobs.countDocuments({
                    postedBy: existingJob.postedBy,
                    status: "Active"
                });
                if (activeCount >= 10) {
                    return res.status(403).send({
                        error: "Plan limit reached: You cannot activate this job because you already have 10 active jobs. Please close or delete another job first."
                    });
                }
            }
        }

        const updateDoc = { $set: updateData };
        const result = await jobs.updateOne(query, updateDoc);
        res.send(result);
    } catch (err) {
        res.status(500).send({ error: err.message });
    }
})

app.delete('/jobs/:id', verifyToken, verifyRecruiterOrAdmin, async (req, res) => {
    try {
        const id = req.params.id;
        const query = ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { _id: id };
        const existingJob = await jobs.findOne(query);
        if (!existingJob) {
            return res.status(404).send({ error: "Job not found" });
        }
        const role = String(req.user?.role || '').toLowerCase();
        if (role !== 'admin') {
            const isOwner =
                existingJob.recruiterId === req.user._id.toString() ||
                existingJob.postedBy === req.user.email;
            if (!isOwner) {
                return res.status(403).send({ message: 'Forbidden: You can only delete your own jobs' });
            }
        }
        const result = await jobs.deleteOne(query);
        res.send(result);
    } catch (err) {
        res.status(500).send({ error: err.message });
    }
})

// APPLICATIONS API: http://localhost:5000/applications
app.get('/applications', verifyToken, async (req, res, next) => {
    if (!req.query.applicationId && !req.query.jobId) {
        return verifyAdmin(req, res, next);
    }
    next();
}, async (req, res) => {
    try {
        const query = {};
        if (req.query.applicationId) {
            query.userId = req.query.applicationId;
        }
        if (req.query.jobId) {
            const jobQuery = { _id: new ObjectId(req.query.jobId) };
            const job = await jobs.findOne(jobQuery);
            if (job.recruiterId !== req.user._id.toString() && req.user.role !== 'admin') {
                res.status(403).send({ message: 'Forbidden' })
                return;
            }
            query.jobId = req.query.jobId;
        }
        const cursor = applications.find(query).sort({ appliedAt: -1 });
        const result = await cursor.toArray();
        res.send(result);
    } catch (err) {
        res.status(500).send({ error: err.message });
    }
});

// Update application status
app.patch('/applications/:id', verifyToken, verifyRecruiter, async (req, res) => {
    try {
        const id = req.params.id;
        const { status, notes } = req.body;
        const query = ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { _id: id };
        const updateDoc = {
            $set: {
                ...(status && { status }),
                ...(notes !== undefined && { notes }),
                updatedAt: new Date().toISOString(),
            },
        };
        const result = await applications.updateOne(query, updateDoc);
        if (result.matchedCount === 0) {
            return res.status(404).send({ success: false, error: "Application not found." });
        }
        res.send({ success: true, result });
    } catch (err) {
        res.status(500).send({ error: err.message });
    }
});

// Delete application
app.delete('/applications/:id', verifyToken, async (req, res) => {
    try {
        const id = req.params.id;
        const query = ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { _id: id };
        const existingApp = await applications.findOne(query);
        if (!existingApp) {
            return res.status(404).send({ success: false, error: "Application not found." });
        }

        const role = String(req.user?.role || '').toLowerCase();
        const isApplicant =
            existingApp.applicantEmail === req.user.email ||
            existingApp.applicantId === req.user._id.toString() ||
            existingApp.userId === req.user._id.toString();

        if (role !== 'admin' && !isApplicant) {
            return res.status(403).send({ message: 'Forbidden' });
        }

        const result = await applications.deleteOne(query);
        res.send({ success: true, result });
    } catch (err) {
        res.status(500).send({ error: err.message });
    }
});
// Application Count: http://localhost:5000/application/count?email=...
app.get(['/application/count', '/applications/count'], async (req, res) => {
    try {
        const { email, applicantEmail, jobId, status, ...rest } = req.query;
        const query = {};

        const targetEmail = email || applicantEmail;
        if (targetEmail) {
            query.applicantEmail = targetEmail;
        }
        if (jobId) {
            query.jobId = jobId;
        }
        if (status) {
            query.status = status;
        }
        for (const [key, val] of Object.entries(rest)) {
            if (val !== undefined && val !== null && val !== '') {
                query[key] = val;
            }
        }

        const count = await applications.countDocuments(query);
        res.send({ count });
    } catch (err) {
        res.status(500).send({ error: err.message, count: 0 });
    }
});

// Check if a specific user has already applied for a job
app.get('/applications/check', async (req, res) => {
    try {
        const { email, jobId } = req.query;
        if (!email || !jobId) {
            return res.send({ hasApplied: false });
        }
        const existing = await applications.findOne({
            applicantEmail: email,
            jobId: jobId,
        });
        res.send({ hasApplied: Boolean(existing) });
    } catch (err) {
        res.status(500).send({ error: err.message, hasApplied: false });
    }
});

// Submit a new application
app.post('/applications', verifyToken, verifySeeker, async (req, res) => {
    try {
        const applicationData = req.body;
        const { jobId, applicantEmail, applicantRole } = applicationData;

        if (!jobId || !applicantEmail) {
            return res.status(400).send({ error: "jobId and applicantEmail are required." });
        }

        // Strict role check: Only seekers can apply for jobs
        if (applicantRole && applicantRole.toLowerCase() !== "seeker") {
            return res.status(403).send({
                error: `Access denied: Only job seekers can apply for jobs. Your account role is "${applicantRole}".`,
                forbidden: true,
            });
        }

        // Verify role against user account in database if available
        const userRecord = await users.findOne({ email: applicantEmail });
        if (userRecord && userRecord.role && userRecord.role.toLowerCase() !== "seeker") {
            return res.status(403).send({
                error: `Access denied: Only job seekers can apply for jobs. Your account role is "${userRecord.role}".`,
                forbidden: true,
            });
        }

        // Prevent duplicate application
        const existing = await applications.findOne({
            jobId: jobId,
            applicantEmail: applicantEmail,
        });
        if (existing) {
            return res.status(409).send({
                error: "You have already applied for this job.",
                alreadyApplied: true,
                applicationId: existing._id,
            });
        }

        // Enforce application limit for non-premium seekers (max 10 applications)
        const isUserPremium = Boolean(
            userRecord?.premium ||
            userRecord?.isPremium ||
            userRecord?.plan === 'premium' ||
            userRecord?.plan === 'pro' ||
            applicationData.isPremium ||
            applicationData.premium
        );

        if (!isUserPremium) {
            const userAppsCount = await applications.countDocuments({ applicantEmail });
            if (userAppsCount >= 10) {
                return res.status(403).send({
                    error: "Plan limit reached: You have reached the limit of 10 applications. Please upgrade to a premium plan to apply for more jobs.",
                    limitReached: true,
                    count: userAppsCount,
                });
            }
        }

        const newApplication = {
            ...applicationData,
            status: applicationData.status || "Applied",
            appliedAt: applicationData.appliedAt || new Date().toISOString(),
        };

        const result = await applications.insertOne(newApplication);

        // Increment applicantsCount on the job listing
        try {
            const jobQuery = ObjectId.isValid(jobId) ? { _id: new ObjectId(jobId) } : { _id: jobId };
            await jobs.updateOne(jobQuery, { $inc: { applicantsCount: 1 } });
        } catch (jobErr) {
            console.error("Failed to increment applicantsCount:", jobErr);
        }

        res.status(201).send({
            success: true,
            insertedId: result.insertedId,
            message: "Application submitted successfully.",
        });
    } catch (err) {
        res.status(500).send({ error: err.message });
    }
});


// payments related APIs
app.post('/payment/checkout-verify', async (req, res) => {
    try {
        const { sessionId } = req.body;
        if (!sessionId) {
            return res.send({ success: false, message: 'Session ID is required' });
        }

        // Retrieve the session from Stripe (supporting both sessions.retrieve and session.retrive)
        const session = await (stripe.checkout?.sessions?.retrieve
            ? stripe.checkout.sessions.retrieve(sessionId)
            : stripe.checkout.session.retrive(sessionId));

        const {
            status,
            payment_status,
            customer_email,
            metadata,
            payment_intent,
        } = session;

        // 1. is used new session
        // 2. check is the session id for the currently logged in user
        // 3. insert sessionId into the payment Collection
        // 4. update user information as premium user

        if (status === 'complete' && payment_status === 'paid') {
            const sessionQuery = { sessionId };
            const existingPayment = await payments.findOne(sessionQuery);
            if (existingPayment) {
                return res.send({ success: false, message: 'Payment already verified' });
            }

            const payment = {
                sessionId,
                status,
                payment_status,
                customer_email,
                userId: metadata?.userId,
                plan: metadata?.plan || 'Pro',
                amount: typeof session.amount_total === 'number' ? session.amount_total / 100 : 29,
                payment_date: new Date(),
                payment_intent,
            };
            const result = await payments.insertOne(payment);

            // update the user table
            let updateResult = null;
            if (metadata?.userId) {
                const userQuery = ObjectId.isValid(metadata.userId)
                    ? { _id: new ObjectId(metadata.userId) }
                    : { _id: metadata.userId };

                const updatedDoc = {
                    $set: {
                        premium: true,
                    },
                };
                updateResult = await users.updateOne(userQuery, updatedDoc);
            }

            return res.send({ success: true, result, updateResult });
        }

        res.send({ success: false, message: 'Payment Verification Failed' });
    } catch (err) {
        console.error("Error in /payment/checkout-verify:", err);
        res.status(500).send({ success: false, message: err.message });
    }
});





// GET payments by userId or customer_email (full list requires admin bearer token)
app.get('/payments', async (req, res, next) => {
    const { userId, email } = req.query;
    if (!userId && !email) {
        return verifyToken(req, res, () => verifyAdmin(req, res, next));
    }
    next();
}, async (req, res) => {
    try {
        const { userId, email } = req.query;
        const query = {};
        if (userId && email) {
            query.$or = [{ userId: userId }, { customer_email: email }];
        } else if (userId) {
            query.userId = userId;
        } else if (email) {
            query.customer_email = email;
        }
        const userPayments = await payments.find(query).sort({ payment_date: -1 }).toArray();
        res.send(userPayments);
    } catch (err) {
        console.error("Error in GET /payments:", err);
        res.status(500).send({ error: err.message });
    }
});

app.listen(PORT, () => {
    console.log(`hire loop is running on ${PORT}`)
})

