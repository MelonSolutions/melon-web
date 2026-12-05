/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Save, Plus, Trash2, UploadCloud, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { createKYCUser, uploadImageToCloudinary, ApiError } from '@/lib/api/kyc';
import { apiClient } from '@/lib/api/auth';
import { useAuthContext } from '@/context/AuthContext';
import { isMelonPlatformUser } from '@/lib/melon-admin';
import { useToast } from '@/components/ui/Toast';
import { useFormValidation } from '@/hooks/useFormValidation';
import { Button } from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { useNigeriaLocations } from '@/lib/nigeria-locations';
import { AddressSearch } from '@/components/kyc/AddressSearch';
import type { ResolvedAddress } from '@/lib/api/places';
import { CUSTOMER_TYPE_OPTIONS, isSycamoreOrganization } from '@/types/kyc';

interface AddressData {
  id: string;
  label: string;
  streetNumber: string;
  streetName: string;
  landmark: string;
  city: string;
  lga: string;
  state: string;
  country: string;
  notes: string;
  /** From a picked suggestion; sent so core skips geocoding */
  latitude?: number;
  longitude?: number;
}

// Changing any of these after picking a suggestion makes its pin stale.
// Street number and landmark don't move the pin (Google rarely has house
// numbers in Nigeria; the pick is street-level either way).
const PIN_FIELDS: (keyof AddressData)[] = ['streetName', 'city', 'lga', 'state', 'country'];

interface UploadedDocument {
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize?: number;
  documentType: string;
}

interface CreateKYCFormData {
  loanId: string;
  loanType: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  occupation: string;
  customerType: string;
  bvn: string;
  nin: string;
  passportNumber: string;
  addresses: AddressData[];
  organizationId: string;
  relogReason: string;
  documents: UploadedDocument[];
}

const ADDRESS_LABELS = [
  'Home Address',
  'Work Address',
  'Guarantor 1 - Home',
  'Guarantor 1 - Work',
  'Guarantor 2 - Home',
  'Guarantor 2 - Work',
  'Other',
];

const LOAN_TYPES = [
  { value: 'PERSONAL', label: 'Personal Loan' },
  { value: 'BUSINESS', label: 'Business Loan' },
  { value: 'DOCUMENT_VERIFICATION', label: 'Document Verification (Purchase Order, Invoices)' },
  { value: 'NEW_CUSTOMER', label: 'New Customer Verification' },
];

const createEmptyAddress = (index: number): AddressData => ({
  id: `address-${Date.now()}-${index}`,
  label: index === 0 ? 'Home Address' : ADDRESS_LABELS[index] || 'Other',
  streetNumber: '',
  streetName: '',
  landmark: '',
  city: '',
  lga: '',
  state: '',
  country: 'Nigeria',
  notes: '',
});

const validatePhoneNumber = (phone: string): string | undefined => {
  const trimmed = phone.trim();

  if (!trimmed) {
    return 'Phone number is required';
  }

  if (!trimmed.startsWith('+234')) {
    return 'Phone number must start with +234';
  }

  const digitsAfterCode = trimmed.slice(4);

  if (!/^\d+$/.test(digitsAfterCode)) {
    return 'Phone number can only contain digits after +234';
  }

  if (digitsAfterCode.length !== 10) {
    return 'Phone number must be exactly 10 digits after +234';
  }

  return undefined;
};

export default function AddKYCUserPage() {
  const router = useRouter();
  const { user, organization, isAuthenticated, isLoading: authLoading } = useAuthContext();
  const { addToast } = useToast();
  const [creating, setCreating] = useState(false);

  // /kyc/create lives outside DashboardLayout; redirect signed-out visitors
  // so they never fill out the form without an active session.
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [authLoading, isAuthenticated, router]);
  const [phoneError, setPhoneError] = useState<string | undefined>(undefined);
  const [needsRelog, setNeedsRelog] = useState<boolean>(false);
  const [cityStateWarnings, setCityStateWarnings] = useState<Record<string, string | undefined>>({});
  const [isUploading, setIsUploading] = useState(false);
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [loadingOrgs, setLoadingOrgs] = useState(false);
  const [customerTypeError, setCustomerTypeError] = useState<string | undefined>(undefined);

  const { states, stateLgas, validateCityState, loading: locationsLoading } = useNigeriaLocations();

  const stateOptions = useMemo(() => {
    return states.map(state => ({ value: state, label: state }));
  }, [states]);

  const isMelonAdmin = isMelonPlatformUser(user, organization);

  useEffect(() => {
    if (!isMelonAdmin) return;

    const fetchOrgs = async () => {
      try {
        setLoadingOrgs(true);
        const data = await apiClient.getOrganizations();
        const orgList = Array.isArray(data) ? data : (data as any)?.data || [];
        const filteredOrgs = orgList.filter((org: any) => !org.name?.toLowerCase().startsWith('trial-'));
        setOrganizations(filteredOrgs);
      } catch (error) {
        console.error('Failed to fetch organizations:', error);
      } finally {
        setLoadingOrgs(false);
      }
    };
    fetchOrgs();
  }, [isMelonAdmin]);

  const [formData, setFormData] = useState<CreateKYCFormData>({
    loanId: '',
    loanType: 'PERSONAL',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    occupation: '',
    customerType: '',
    bvn: '',
    nin: '',
    passportNumber: '',
    addresses: [createEmptyAddress(0)],
    organizationId: '',
    relogReason: '',
    documents: [],
  });

  const targetOrganization = isMelonAdmin && formData.organizationId
    ? organizations.find(org => (org._id || org.id) === formData.organizationId)
    : user?.organization ?? organization ?? { name: user?.organizationName };
  const requiresCustomerType = isSycamoreOrganization(targetOrganization);
  const showCustomerType = requiresCustomerType || isMelonAdmin;

  const { handleSubmit, isSubmitting, getFieldError, handleFieldChange, handleFieldBlur } = useFormValidation({
    schema: {
      firstName: {
        required: true,
        minLength: 2,
        maxLength: 50
      },
      lastName: {
        required: true,
        minLength: 2,
        maxLength: 50
      },
      email: {
        required: false,
        pattern: formData.email ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/ : undefined
      },
      occupation: {
        required: false,
        minLength: 2,
      },
    },
    onSubmit: async () => {
    }
  });

  const handleAddAddress = () => {
    if (formData.addresses.length >= 5) {
      addToast({
        type: 'warning',
        title: 'Maximum Addresses Reached',
        message: 'You can add up to 5 addresses per verification request.',
      });
      return;
    }

    setFormData(prev => ({
      ...prev,
      addresses: [...prev.addresses, createEmptyAddress(prev.addresses.length)],
    }));
  };

  const handleRemoveAddress = (addressId: string) => {
    if (formData.addresses.length === 1) {
      addToast({
        type: 'error',
        title: 'Cannot Remove',
        message: 'At least one address is required.',
      });
      return;
    }

    setFormData(prev => ({
      ...prev,
      addresses: prev.addresses.filter(addr => addr.id !== addressId),
    }));

    setCityStateWarnings(prev => {
      const updated = { ...prev };
      delete updated[addressId];
      return updated;
    });
  };

  const handleStateChange = (addressId: string, newState: string, currentCity: string) => {
    setFormData(prev => ({
      ...prev,
      addresses: prev.addresses.map(addr =>
        addr.id === addressId
          ? { ...addr, state: newState, lga: '', latitude: undefined, longitude: undefined }
          : addr
      ),
    }));

    const warning = validateCityState(currentCity, newState);
    setCityStateWarnings(prev => ({
      ...prev,
      [addressId]: warning,
    }));
  };

  const handleCityChange = (addressId: string, newCity: string, currentState: string) => {
    handleAddressFieldUpdate(addressId, 'city', newCity);
    if (cityStateWarnings[addressId]) {
      const warning = validateCityState(newCity, currentState);
      setCityStateWarnings(prev => ({
        ...prev,
        [addressId]: warning,
      }));
    }
  };

  const handleCityBlur = (addressId: string, city: string, state: string) => {
    const warning = validateCityState(city, state);
    setCityStateWarnings(prev => ({
      ...prev,
      [addressId]: warning,
    }));
  };

  const handleAddressFieldUpdate = (addressId: string, field: keyof AddressData, value: string) => {
    setFormData(prev => ({
      ...prev,
      addresses: prev.addresses.map(addr =>
        addr.id === addressId
          ? {
              ...addr,
              [field]: value,
              ...(PIN_FIELDS.includes(field) && { latitude: undefined, longitude: undefined }),
            }
          : addr
      ),
    }));
  };

  const handleAddressPicked = (addressId: string, picked: ResolvedAddress) => {
    setFormData(prev => ({
      ...prev,
      addresses: prev.addresses.map(addr =>
        addr.id === addressId
          ? {
              ...addr,
              streetNumber: picked.streetNumber ?? '',
              streetName: picked.streetName ?? '',
              city: picked.city ?? '',
              lga: picked.lga ?? '',
              state: picked.state ?? addr.state,
              country: picked.country ?? addr.country,
              latitude: picked.latitude,
              longitude: picked.longitude,
            }
          : addr
      ),
    }));
    setCityStateWarnings(prev => ({ ...prev, [addressId]: undefined }));
  };

  // A reason only applies to the duplicate it was written for; once the box is
  // hidden it must not be sent with a later submit.
  const dismissRelog = () => {
    setNeedsRelog(false);
    setFormData(prev => ({ ...prev, relogReason: '' }));
  };

  const handlePhoneChange = (value: string) => {
    setFormData(prev => ({ ...prev, phone: value }));
    if (needsRelog) dismissRelog();

    if (value.trim()) {
      const error = validatePhoneNumber(value);
      setPhoneError(error);
    } else {
      setPhoneError(undefined);
    }
  };

  const handlePhoneBlur = () => {
    if (formData.phone.trim()) {
      const error = validatePhoneNumber(formData.phone);
      setPhoneError(error);
    }
  };

  const handleSave = async () => {
    if (creating) return;

    const phoneValidationError = validatePhoneNumber(formData.phone);
    if (phoneValidationError) {
      setPhoneError(phoneValidationError);
      addToast({
        type: 'error',
        title: 'Invalid Phone Number',
        message: phoneValidationError,
      });
      return;
    }

    try {
      setCreating(true);
      const isValid = await handleSubmit(formData);
      if (!isValid) {
        setCreating(false);
        return;
      }

      const hasValidAddress = formData.addresses.some(addr =>
        addr.city || addr.state || addr.streetName
      );

      if (!hasValidAddress) {
        addToast({
          type: 'error',
          title: 'Address Required',
          message: 'Please provide at least one address with city, state, or street name.',
        });
        setCreating(false);
        return;
      }

      if (requiresCustomerType && !formData.customerType) {
        setCustomerTypeError('Customer type is required');
        addToast({
          type: 'error',
          title: 'Customer Type Required',
          message: 'Please select whether this is a first time or return customer.',
        });
        setCreating(false);
        return;
      }

      const missingInstructions = formData.addresses.some(addr => !addr.notes || !addr.notes.trim());
      if (missingInstructions) {
        addToast({
          type: 'error',
          title: 'Instructions Required',
          message: 'Please provide instructions for the agent for each address.',
        });
        setCreating(false);
        return;
      }

      // City-State cross-validation guard
      const newWarnings: Record<string, string | undefined> = {};
      let hasMismatch = false;
      for (const addr of formData.addresses) {
        if (addr.city && addr.state) {
          const warning = validateCityState(addr.city, addr.state);
          if (warning) {
            newWarnings[addr.id] = warning;
            hasMismatch = true;
          }
        }
      }

      if (hasMismatch || Object.values(cityStateWarnings).some(w => !!w)) {
        setCityStateWarnings(prev => ({ ...prev, ...newWarnings }));
        addToast({
          type: 'error',
          title: 'Location Mismatch',
          message: 'Please resolve the city and state mismatch before submitting.',
        });
        setCreating(false);
        return;
      }

      const requestData = {
        loanType: formData.loanType as any,
        firstName: formData.firstName,
        lastName: formData.lastName,
        ...(formData.email && { email: formData.email }),
        phone: formData.phone,
        ...(formData.loanId && { loanId: formData.loanId }),
        ...(formData.occupation && { occupation: formData.occupation }),
        ...(showCustomerType && formData.customerType && { customerType: formData.customerType as any }),
        ...(formData.bvn && { bvn: formData.bvn }),
        ...(formData.nin && { nin: formData.nin }),
        ...(formData.passportNumber && { passportNumber: formData.passportNumber }),
        ...(formData.organizationId && { organizationId: formData.organizationId }),
        ...(formData.relogReason && { relogReason: formData.relogReason }),
        addresses: formData.addresses.map(addr => ({
          label: addr.label,
          ...(addr.streetNumber && { streetNumber: addr.streetNumber }),
          ...(addr.streetName && { streetName: addr.streetName }),
          ...(addr.landmark && { landmark: addr.landmark }),
          ...(addr.city && { city: addr.city }),
          ...(addr.lga && { lga: addr.lga }),
          ...(addr.state && { state: addr.state }),
          ...(addr.country && { country: addr.country }),
          ...(addr.notes && { notes: addr.notes }),
          ...(typeof addr.latitude === 'number' &&
            typeof addr.longitude === 'number' && { latitude: addr.latitude, longitude: addr.longitude }),
        })),
        documents: formData.documents,
      };

      const result = await createKYCUser(requestData);

      addToast({
        type: 'success',
        title: 'Request Created',
        message: `Verification request created with ${formData.addresses.length} address${formData.addresses.length > 1 ? 'es' : ''}.`,
      });

      router.push(`/kyc/${result._id}`);
    } catch (error) {
      setCreating(false);
      console.error('Failed to create KYC request:', error);

      if (error instanceof ApiError) {
        if (
          error.message === 'EMAIL_EXISTS_NEEDS_REASON' ||
          error.message === 'DUPLICATE_EXISTS_NEEDS_REASON' ||
          error.message.includes('relogReason')
        ) {
          setNeedsRelog(true);
          addToast({
            type: 'warning',
            title: 'Existing Record Found',
            message: error.message.includes('relogReason')
              ? error.message
              : error.message === 'EMAIL_EXISTS_NEEDS_REASON'
              ? 'An active or rejected job already exists for this email. Please provide a reason to relog.'
              : 'A duplicate record (Loan ID, Phone, or Name) already exists. Please provide a reason to relog.',
          });
        } else if (error.code === 'DUPLICATE_USER' || error.message.includes('already exists')) {
          addToast({
            type: 'error',
            title: 'Request Already Exists',
            message: error.message || 'A verification request with these details already exists in your organization.',
          });
        } else if (error.status === 401) {
          addToast({
            type: 'error',
            title: 'Session Expired',
            message: error.message || 'Your session has expired. Please sign in again.',
          });
        } else if (error.status === 403) {
          addToast({
            type: 'error',
            title: 'Permission Denied',
            message: 'You do not have permission to create a new request.',
          });
        } else if (error.status >= 500) {
          addToast({
            type: 'error',
            title: 'Server Error',
            message: 'Something went wrong. Please try again.',
          });
        } else {
          addToast({
            type: 'error',
            title: 'Failed to Create Request',
            message: error.message,
          });
        }
      } else if (error instanceof Error && error.name === 'NetworkError') {
        addToast({
          type: 'error',
          title: 'Connection Error',
          message: error.message || "We couldn't reach Melon. Check your internet connection and try again.",
        });
      } else if (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
        addToast({
          type: 'error',
          title: 'Request Timed Out',
          message: error.message || 'This is taking longer than usual. Please try again.',
        });
      } else {
        addToast({
          type: 'error',
          title: 'Unexpected Error',
          message:
            error instanceof Error && error.message
              ? error.message
              : 'Something went wrong. Please try again.',
        });
      }
    }
  };

  const handleFieldUpdate = (field: keyof Omit<CreateKYCFormData, 'addresses'>, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (field === 'organizationId') setCustomerTypeError(undefined);
    if (needsRelog && ['firstName', 'lastName', 'email', 'loanId', 'phone'].includes(field)) {
      dismissRelog();
    }
    handleFieldChange(field, value);
  };

  const formatPhoneNumber = (value: string) => {
    let cleaned = value.replace(/\D/g, '');

    if (!value.startsWith('+234')) {
      if (cleaned.startsWith('234')) {
        cleaned = cleaned.slice(3);
      } else if (cleaned.startsWith('0')) {
        cleaned = cleaned.slice(1);
      }
      return '+234' + cleaned.slice(0, 10);
    }

    return value.slice(0, 14);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-surface border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/kyc" className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-lg font-semibold text-gray-900">Create Verification Request</h1>
              <p className="text-sm text-gray-500">Enter customer details for address verification</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/kyc">
              <Button variant="secondary" size="md">
                Cancel
              </Button>
            </Link>
            <Button
              variant="primary"
              size="md"
              onClick={handleSave}
              loading={creating}
              disabled={creating || !!phoneError || Object.values(cityStateWarnings).some(w => !!w)}
              icon={<Save className="w-4 h-4" />}
            >
              Create Request
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`grid grid-cols-1 md:grid-cols-${organizations.length > 0 ? '3' : '2'} gap-6 mb-6 pb-6 border-b border-gray-100`}>
              <Input
                label="Loan ID (Optional)"
                value={formData.loanId}
                onChange={(e) => handleFieldUpdate('loanId', e.target.value)}
                placeholder="e.g. LN-12345"
              />

              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">
                  Request Category (Optional)
                </label>
                <CustomSelect
                  value={formData.loanType}
                  onChange={(value) => handleFieldUpdate('loanType', value)}
                  options={LOAN_TYPES}
                  placeholder="Select category"
                />
              </div>

              {isMelonAdmin && organizations.length > 0 && (
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700">
                    Source Organization <span className="text-red-500">*</span>
                  </label>
                  <CustomSelect
                    value={formData.organizationId}
                    onChange={(value) => handleFieldUpdate('organizationId', value)}
                    options={organizations.map(org => ({ value: org._id || org.id, label: org.name }))}
                    placeholder="Select source"
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                label="First Name"
                required
                value={formData.firstName}
                onChange={(e) => handleFieldUpdate('firstName', e.target.value)}
                onBlur={(e) => handleFieldBlur('firstName', e.target.value)}
                error={getFieldError('firstName')}
                placeholder="Enter first name"
              />

              <Input
                label="Last Name"
                required
                value={formData.lastName}
                onChange={(e) => handleFieldUpdate('lastName', e.target.value)}
                onBlur={(e) => handleFieldBlur('lastName', e.target.value)}
                error={getFieldError('lastName')}
                placeholder="Enter last name"
              />

              <Input
                label="Phone Number"
                required
                value={formData.phone}
                onChange={(e) => handlePhoneChange(formatPhoneNumber(e.target.value))}
                onBlur={handlePhoneBlur}
                error={phoneError}
                placeholder="+234..."
                helperText="Format: +234 followed by 10 digits"
              />

              <div className="space-y-4">
                <Input
                  label="Email (Optional)"
                  type="email"
                  value={formData.email}
                  onChange={(e) => {
                    handleFieldUpdate('email', e.target.value);
                    if (needsRelog) dismissRelog();
                  }}
                  onBlur={(e) => handleFieldBlur('email', e.target.value)}
                  error={getFieldError('email')}
                  placeholder="user@example.com"
                />

                {needsRelog && (
                  <div className="bg-orange-50 border border-orange-200 p-4 rounded-lg space-y-3 animate-in fade-in zoom-in duration-200">
                    <div>
                      <h4 className="text-sm font-semibold text-orange-800">Existing Record Detected</h4>
                      <p className="text-sm text-orange-700 mt-1">
                        A KYC request with these details (Email, Loan ID, Phone, or Name) at the same address already exists, either in progress or completed. To create it again, give the reason. It is saved on the new request.
                      </p>
                    </div>
                    <textarea
                      placeholder="e.g. Rejecting old job due to unreadable images..."
                      required
                      value={formData.relogReason}
                      onChange={(e) => handleFieldUpdate('relogReason', e.target.value)}
                      className="w-full text-sm rounded-md border-orange-300 shadow-sm focus:border-orange-500 focus:ring-orange-500"
                      rows={3}
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
              <Input
                label="Occupation or Business Type (Optional)"
                value={formData.occupation}
                onChange={(e) => handleFieldUpdate('occupation', e.target.value)}
                onBlur={(e) => handleFieldBlur('occupation', e.target.value)}
                error={getFieldError('occupation')}
                placeholder="e.g. Civil Servant, Banker, Spare Parts Dealer..."
                helperText="Enter customer's primary occupation or business description"
              />

              {showCustomerType && (
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700">
                    {requiresCustomerType ? (
                      <>Customer Type <span className="text-red-500">*</span></>
                    ) : (
                      'Customer Type (Optional)'
                    )}
                  </label>
                  <CustomSelect
                    value={formData.customerType}
                    onChange={(value) => {
                      handleFieldUpdate('customerType', value);
                      setCustomerTypeError(undefined);
                    }}
                    options={CUSTOMER_TYPE_OPTIONS}
                    placeholder="Select customer type"
                  />
                  {customerTypeError && (
                    <p className="text-sm text-red-600">{customerTypeError}</p>
                  )}
                </div>
              )}

              <Input
                label="BVN (Optional)"
                value={formData.bvn}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, '');
                  handleFieldUpdate('bvn', value);
                }}
                placeholder="Enter 11-digit BVN"
                maxLength={11}
              />

              <Input
                label="NIN (Optional)"
                value={formData.nin}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, '');
                  handleFieldUpdate('nin', value);
                }}
                placeholder="Enter 11-digit NIN"
                maxLength={11}
              />

              <Input
                label="Passport Number (Optional)"
                value={formData.passportNumber}
                onChange={(e) => handleFieldUpdate('passportNumber', e.target.value.toUpperCase())}
                placeholder="A12345678"
              />
            </div>
          </CardContent>
        </Card>

        {formData.addresses.map((address, index) => (
          <Card key={address.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>
                  Address {index + 1}
                  {index === 0 && <span className="text-sm font-normal text-gray-500 ml-2">(Required)</span>}
                </CardTitle>
                {index > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveAddress(address.id)}
                    icon={<Trash2 className="w-4 h-4" />}
                  >
                    Remove
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {index === 0 && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <p className="text-sm text-blue-700">
                      Enter address details. GPS coordinates will be automatically generated and sent to nearby agents for verification.
                      {formData.addresses.length > 1 && ' Each address will be assigned to agents in its respective location.'}
                    </p>
                  </div>
                )}

                <AddressSearch onSelect={(picked) => handleAddressPicked(address.id, picked)} />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Address Label
                    </label>
                    <CustomSelect
                      value={address.label}
                      onChange={(value) => handleAddressFieldUpdate(address.id, 'label', value)}
                      options={ADDRESS_LABELS.map(label => ({
                        value: label,
                        label: label
                      }))}
                      placeholder="Select address type"
                    />
                  </div>
                  <Input
                    label="Street Number"
                    value={address.streetNumber}
                    onChange={(e) => handleAddressFieldUpdate(address.id, 'streetNumber', e.target.value)}
                    placeholder="e.g., 45"
                  />

                  <Input
                    label="Street Name"
                    value={address.streetName}
                    onChange={(e) => handleAddressFieldUpdate(address.id, 'streetName', e.target.value)}
                    placeholder="e.g., Adeniran Ogunsanya"
                  />
                </div>

                <Input
                  label="Landmark or Nearest Bus Stop"
                  value={address.landmark}
                  onChange={(e) => handleAddressFieldUpdate(address.id, 'landmark', e.target.value)}
                  placeholder="e.g., Opposite Shoprite"
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <SearchableSelect
                    label="State"
                    value={address.state}
                    onChange={(val) => handleStateChange(address.id, val, address.city)}
                    options={stateOptions}
                    placeholder={locationsLoading ? 'Loading states...' : 'Select state'}
                    allowOther
                    otherPlaceholder="Enter custom state..."
                  />

                  <SearchableSelect
                    key={`lga-${address.id}-${address.state}`}
                    label="LGA"
                    value={address.lga}
                    onChange={(val) => handleAddressFieldUpdate(address.id, 'lga', val)}
                    options={(stateLgas[address.state] || []).map(lga => ({ value: lga, label: lga }))}
                    placeholder={address.state ? 'Select LGA' : 'Select state first'}
                    disabled={!address.state}
                    allowOther
                    otherPlaceholder="Enter custom LGA..."
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Input
                    label="City/Town"
                    value={address.city}
                    onChange={(e) => handleCityChange(address.id, e.target.value, address.state)}
                    onBlur={() => handleCityBlur(address.id, address.city, address.state)}
                    placeholder="e.g., Surulere"
                    error={cityStateWarnings[address.id]}
                  />

                  <Input
                    label="Country"
                    value={address.country}
                    onChange={(e) => handleAddressFieldUpdate(address.id, 'country', e.target.value)}
                    placeholder="e.g., Nigeria"
                  />

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Instructions for Agent <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      required
                      rows={3}
                      className="w-full px-4 py-2 bg-surface border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm resize-none"
                      placeholder="e.g. Call before coming, The building has a blue gate..."
                      value={address.notes}
                      onChange={(e) => handleAddressFieldUpdate(address.id, 'notes', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        <Card>
          <CardHeader>
            <CardTitle>Documents</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <p className="text-sm text-gray-700">
                  Upload any supporting documents (e.g., ID, utility bill, purchase order).
                </p>
              </div>

              {formData.documents.length > 0 && (
                <ul className="space-y-2 mb-4">
                  {formData.documents.map((doc, i) => (
                    <li key={i} className="flex items-center justify-between p-2 bg-surface border rounded">
                      <span className="text-sm truncate">{doc.fileName}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const updated = [...formData.documents];
                          updated.splice(i, 1);
                          setFormData(prev => ({ ...prev, documents: updated }));
                        }}
                        icon={<Trash2 className="w-4 h-4" />}
                      >
                        Remove
                      </Button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-gray-300 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors relative cursor-pointer group">
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  disabled={isUploading}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;

                    setIsUploading(true);
                    try {
                      const url = await uploadImageToCloudinary(file);
                      setFormData(prev => ({
                        ...prev,
                        documents: [
                          ...prev.documents,
                          {
                            fileName: file.name,
                            fileUrl: url,
                            fileType: file.type,
                            fileSize: file.size,
                            documentType: 'OTHER'
                          }
                        ]
                      }));
                      addToast({
                        type: 'success',
                        title: 'Upload Successful',
                        message: `${file.name} uploaded successfully.`
                      });
                    } catch (err: any) {
                      addToast({
                        type: 'error',
                        title: 'Upload Failed',
                        message: err.message || 'Failed to upload document'
                      });
                    } finally {
                      setIsUploading(false);
                    }
                    e.target.value = '';
                  }}
                />
                
                <div className="flex flex-col items-center justify-center text-center space-y-2">
                  {isUploading ? (
                    <>
                      <Loader2 className="w-10 h-10 text-primary animate-spin" />
                      <p className="text-sm font-medium text-gray-700">Uploading document...</p>
                    </>
                  ) : (
                    <>
                      <div className="p-3 bg-surface rounded-full shadow-sm group-hover:scale-105 transition-transform">
                        <UploadCloud className="w-8 h-8 text-primary" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-medium text-gray-900">
                          Click or drag file to this area to upload
                        </p>
                        <p className="text-xs text-gray-500">
                          Supports JPG, PNG and PDF formats
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {formData.addresses.length < 5 && (
          <button
            onClick={handleAddAddress}
            className="w-full p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-primary hover:bg-primary-light transition-colors flex items-center justify-center gap-2 text-gray-600 hover:text-primary"
          >
            <Plus className="w-5 h-5" />
            <span className="font-medium">Add Another Address ({formData.addresses.length}/5)</span>
          </button>
        )}
      </div>
    </div>
  );
}
