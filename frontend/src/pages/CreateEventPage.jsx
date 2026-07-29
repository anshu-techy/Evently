import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '../lib/api';

export default function CreateEventPage() {
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { isSubmitting } } = useForm({
    defaultValues: {
      category: 'Technology',
      refundPolicy: 'DAYS_7_BEFORE',
      capacity: 100,
    },
  });

  const onSubmit = async (data) => {
    try {
      const formData = new FormData();
      Object.entries(data).forEach(([key, value]) => {
        if (key !== 'banner' && value) formData.append(key, value);
      });

      if (data.banner?.[0]) formData.append('banner', data.banner[0]);

      formData.append('venue', JSON.stringify({
        name: data.venueName,
        address: data.address,
        city: data.city,
        state: data.state || '',
        country: 'US',
        capacity: parseInt(data.capacity),
        latitude: parseFloat(data.latitude) || null,
        longitude: parseFloat(data.longitude) || null,
      }));

      formData.append('ticketTypes', JSON.stringify([
        {
          name: 'General',
          price: parseFloat(data.generalPrice) || 0,
          quantity: parseInt(data.generalQty) || 100,
          saleStart: new Date().toISOString(),
          saleEnd: data.endDate,
          benefits: ['Event Access'],
        },
      ]));

      const { data: res } = await api.post('/events', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      await api.patch(`/events/${res.event.id}/publish`);
      toast.success('Event created and published!');
      navigate('/organizer');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create event');
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Create Event</h1>

      <form onSubmit={handleSubmit(onSubmit)} className="glass-card p-8 space-y-6">
        <div>
          <label className="block text-sm font-medium mb-1">Event Title</label>
          <input {...register('title', { required: true })} className="input-field" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Description</label>
          <textarea {...register('description', { required: true })} rows={4} className="input-field" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Category</label>
            <select {...register('category')} className="input-field">
              {['Music', 'Technology', 'Sports', 'Arts', 'Food', 'Business'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Capacity</label>
            <input {...register('capacity')} type="number" className="input-field" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Start Date</label>
            <input {...register('startDate', { required: true })} type="date" className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">End Date</label>
            <input {...register('endDate', { required: true })} type="date" className="input-field" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Start Time</label>
            <input {...register('startTime', { required: true })} type="time" className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">End Time</label>
            <input {...register('endTime')} type="time" className="input-field" />
          </div>
        </div>

        <hr className="border-gray-200 dark:border-gray-700" />
        <h3 className="font-bold">Venue</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="block text-sm font-medium mb-1">Venue Name</label>
            <input {...register('venueName', { required: true })} className="input-field" />
          </div>
          <div className="col-span-2">
            <label className="block text-sm font-medium mb-1">Address</label>
            <input {...register('address', { required: true })} className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">City</label>
            <input {...register('city', { required: true })} className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">State</label>
            <input {...register('state')} className="input-field" />
          </div>
        </div>

        <hr className="border-gray-200 dark:border-gray-700" />
        <h3 className="font-bold">General Admission Ticket</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Price ($)</label>
            <input {...register('generalPrice')} type="number" step="0.01" className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Quantity</label>
            <input {...register('generalQty')} type="number" className="input-field" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Banner Image</label>
          <input {...register('banner')} type="file" accept="image/*" className="input-field" />
        </div>

        <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
          {isSubmitting ? 'Creating...' : 'Create & Publish Event'}
        </button>
      </form>
    </div>
  );
}
