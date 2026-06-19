import 'dotenv/config';
import crypto from 'crypto';
import { connectDB } from './config/db.js';
import { supabase } from './config/supabase.js';
import { User } from './models/User.model.js';
import { Event } from './models/Event.model.js';
import { Registration } from './models/Registration.model.js';

await connectDB();

const NGO_PROOF_BUCKET = 'ngoproof';

async function uploadSeedNGOProof({ organization, email }) {
  const content = [
    `Organization: ${organization}`,
    `Email: ${email}`,
    `Issued At: ${new Date().toISOString()}`,
    'Purpose: Sample NGO verification proof document for admin testing.',
  ].join('\n');

  const fileName = `seed-ngo-proofs/${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${organization
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')}.txt`;

  const { data, error } = await supabase.storage
    .from(NGO_PROOF_BUCKET)
    .upload(fileName, Buffer.from(content), {
      contentType: 'text/plain',
      upsert: false,
    });

  if (error) {
    throw new Error(`Failed to upload seed NGO proof: ${error.message}`);
  }

  const { data: urlData } = supabase.storage.from(NGO_PROOF_BUCKET).getPublicUrl(data?.path || fileName);

  return {
    name: `${organization}-proof.txt`,
    mimeType: 'text/plain',
    size: Buffer.byteLength(content),
    documentUrl: urlData?.publicUrl,
    uploadedAt: new Date(),
  };
}

const seed = async () => {
  try {
    await User.deleteMany();
    await Event.deleteMany();
    await Registration.deleteMany();

    const [approvedNgoProof, pendingNgoProof, rejectedNgoProof] = await Promise.all([
      uploadSeedNGOProof({ organization: 'Helping Hands', email: 'ngo@test.com' }),
      uploadSeedNGOProof({ organization: 'Care India Foundation', email: 'ngo_pending@test.com' }),
      uploadSeedNGOProof({ organization: 'Urban Aid Trust', email: 'ngo_rejected@test.com' }),
    ]);

    const approvedNgo = await User.create({
      name: 'Helping Hands NGO',
      email: 'ngo@test.com',
      password: '123456',
      role: 'ngo',
      organization: 'Helping Hands',
      supportingDocument: approvedNgoProof,
      verificationStatus: 'approved',
      verificationSubmittedAt: new Date(),
      verifiedAt: new Date(),
      verificationNote: 'Seeded approved NGO account',
    });

    await User.create({
      name: 'Care India NGO',
      email: 'ngo_pending@test.com',
      password: '123456',
      role: 'ngo',
      organization: 'Care India Foundation',
      supportingDocument: pendingNgoProof,
      verificationStatus: 'pending',
      verificationSubmittedAt: new Date(),
      verificationNote: 'Pending admin verification',
    });

    await User.create({
      name: 'Urban Aid NGO',
      email: 'ngo_rejected@test.com',
      password: '123456',
      role: 'ngo',
      organization: 'Urban Aid Trust',
      supportingDocument: rejectedNgoProof,
      verificationStatus: 'rejected',
      verificationSubmittedAt: new Date(),
      verifiedAt: new Date(),
      verificationNote: 'Sample rejected NGO for testing',
    });

    await User.create({
      name: 'Platform Admin',
      email: 'admin@test.com',
      password: '123456',
      role: 'admin',
      verificationStatus: 'not_required',
    });

    const coordinator = await User.create({
      name: 'Event Coordinator',
      email: 'coord@test.com',
      password: '123456',
      role: 'coordinator',
      organization: 'Helping Hands',
      createdBy: approvedNgo._id,
    });

    const volunteers = await Promise.all([
      User.create({
        name: 'HrushikeshVolunteer',
        email: 'v1@test.com',
        password: '123456',
        role: 'volunteer',
      }),
      User.create({
        name: 'VedantVolunteer',
        email: 'v2@test.com',
        password: '123456',
        role: 'volunteer',
      }),
      User.create({
        name: 'Volunteer 3',
        email: 'v3@test.com',
        password: '123456',
        role: 'volunteer',
      }),
    ]);

    const event1 = await Event.create({
      title: 'Tree Plantation Drive',
      description: 'Planting trees in city park',
      location: 'Central Park, Mumbai',
      ngoId: approvedNgo._id,
      coordinatorId: coordinator._id,
      date: new Date(),
      volunteersRequired: 20,
      mode: 'Offline',
    });

    await Registration.insertMany(
      volunteers.map((v) => ({
        volunteerId: v._id,
        eventId: event1._id,
        status: 'pending',
      }))
    );

    await Event.findByIdAndUpdate(event1._id, {
      registeredVolunteers: volunteers.map((v) => v._id),
    });

    console.log('Database seeded successfully');
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

seed();
