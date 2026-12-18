/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuthContext } from '@/context/AuthContext';
import { getKYCDashboardStats } from '@/lib/api/kyc';
import { sellerVisitsApi } from '@/lib/api/seller-visits';
import { isMelonPlatformUser } from '@/lib/melon-admin';
import {
  Clock,
  Download,
  Share2,
  RefreshCw,
  Maximize2,
  Trash2,
  Plus
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { LayerManager } from '@/components/map-view/LayerManager';
import { ImportDataModal } from '@/components/ImportDataModal';
import { ProjectLocation, MapFilters } from '@/types/geospatial';
import { DataService, Layer, SAMPLE_MALARIA_DATA } from '@/utils/dataService';

// Dynamically import map components
const InteractiveMap = dynamic(
  () => import('@/components/map-view/InteractiveMap'),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600 font-medium">Loading interactive map...</p>
          <p className="text-sm text-gray-500 mt-1">Preparing your geospatial data</p>
        </div>
      </div>
    )
  }
);

export default function MapViewPage() {
  const router = useRouter();
  const { isTrial, isLoading: authLoading, user, organization } = useAuthContext();

  useEffect(() => {
    if (!authLoading && isTrial) {
      router.push('/reports');
    }
  }, [isTrial, authLoading, router]);

  const searchParams = useSearchParams();
  const kycLayerRequested = searchParams.get('layer') === 'kyc';
  const focusId = searchParams.get('focus');
  const focalLat = searchParams.get('lat');
  const focalLng = searchParams.get('lng');
  const orgId = searchParams.get('orgId') || undefined;
  const month = searchParams.get('month') || undefined;
  const startDate = searchParams.get('startDate') || undefined;
  const endDate = searchParams.get('endDate') || undefined;
  
  const [selectedProject, setSelectedProject] = useState<ProjectLocation | null>(null);
  const [sidebarView, setSidebarView] = useState<'analytics' | 'details'>('analytics');
  const [timeRange, setTimeRange] = useState<[string, string]>(['2020-01-01', '2024-12-31']);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showCoverage, setShowCoverage] = useState(true);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importedDatasets, setImportedDatasets] = useState<any[]>([]);

  const [layers, setLayers] = useState<Layer[]>([]);
  const kycLoadedRef = useRef(false);

  // Effect to load KYC data if requested
  useEffect(() => {
    if (kycLayerRequested && !kycLoadedRef.current) {
      const fetchKYCData = async () => {
        try {
          const stats = await getKYCDashboardStats(orgId, {
            month,
            startDate,
            endDate
          });
          if (stats.locations && stats.locations.length > 0) {
            kycLoadedRef.current = true;
            const kycPoints = stats.locations.map((loc: any, index: number) => ({
              id: loc._id || `kyc-${index}`,
              title: loc.customer || 'KYC Request',
              description: `Status: ${loc.status}`,
              lat: loc.lat,
              lng: loc.lng,
              sector: 'Finance' as any,
              status: (loc.status === 'VERIFIED' ? 'active' : 'inactive') as any,
              kycStatus: loc.status,
              impactScore: 100,
              beneficiaries: 1,
              coverage: 0,
              activeAgents: 0,
              // Rich address data
              streetNumber: loc.streetNumber,
              streetName: loc.streetName,
              landmark: loc.landmark,
              city: loc.city,
              lga: loc.lga,
              state: loc.state,
              country: loc.country,
              phone: loc.phone,
              loanId: loc.loanId,
              loanType: loc.loanType,
              submittedAt: loc.submittedAt,
              verifiedAt: loc.verifiedAt,
              rejectionReason: loc.rejectionReason,
              rejectionNote: loc.rejectionNote,
              verifiedAddress: loc.verificationData?.verifiedAddress,
              agentNotes: loc.verificationData?.agentNotes,
            }));

            const kycLayer: Layer = {
              id: 'kyc-mapping-spread',
              name: 'KYC Mapping Spread',
              visible: true,
              type: 'points',
              count: kycPoints.length,
              color: '#10b981', // Emerald
              opacity: 80,
              data: kycPoints,
              description: 'Real-time spread of KYC verification activities',
              createdAt: new Date()
            };

            setLayers(prev => {
              // Avoid duplicates
              if (prev.find(l => l.id === kycLayer.id)) return prev;
              return [kycLayer, ...prev];
            });

            addToast({
              type: 'success',
              title: 'KYC Layer Loaded',
              message: `Showing spread of ${kycPoints.length} recent verification activities.`,
            });

            // If a focus ID was provided, select it
            if (focusId) {
              const project = kycPoints.find((p: any) => p.id === focusId);
              if (project) {
                setSelectedProject(project);
                setSidebarView('details');
              }
            }
          }
        } catch (error) {
          console.error('Failed to fetch KYC map data:', error);
        }
      };
      fetchKYCData();
    }
  }, [kycLayerRequested]);

  // Marketplace retailers (Seller visits → Shop pin): Melon staff only
  const retailerLayerRequested = searchParams.get('layer') === 'retailers';
  const isMelonStaff = isMelonPlatformUser(user, organization);
  const retailersLoadedRef = useRef(false);
  useEffect(() => {
    if (!retailerLayerRequested || !isMelonStaff || retailersLoadedRef.current) return;
    retailersLoadedRef.current = true;
    sellerVisitsApi
      .retailers({ queue: 'all', limit: 200 })
      .then((list) => {
        const points = list.items
          .filter((r) => r.location)
          .map((r) => ({
            id: r.id,
            title: r.businessName ?? 'Unnamed shop',
            description: r.verification,
            lat: r.location!.lat,
            lng: r.location!.lng,
            sector: 'Finance' as const,
            status: (r.queue === 'paused' ? 'paused' : 'active') as 'paused' | 'active',
            impactScore: 0,
            beneficiaries: 0,
            coverage: 0,
            activeAgents: 0,
            city: r.city ?? undefined,
            lga: r.lga ?? undefined,
            state: r.state ?? undefined,
            phone: r.phone ?? undefined,
            retailer: {
              code: r.code,
              queue: r.queue,
              verification: r.verification,
              ownerName: r.ownerName,
              address: r.address,
              pausedReason: r.pausedReason,
              openVisit: r.openVisit?.code ?? null,
            },
          }));
        const layer: Layer = {
          id: 'marketplace-retailers',
          name: 'Marketplace retailers',
          visible: true,
          type: 'points',
          count: points.length,
          color: '#f59e0b',
          opacity: 80,
          data: points,
          description: 'Retailer shop pins from the mobile app (seller visits)',
          createdAt: new Date(),
        };
        setLayers((prev) => [layer, ...prev.filter((l) => l.id !== layer.id)]);
        const focused = focusId ? points.find((p) => p.id === focusId) : undefined;
        if (focused) {
          setSelectedProject(focused as ProjectLocation);
          setSidebarView('details');
        }
      })
      .catch((e) => {
        retailersLoadedRef.current = false;
        addToast({ type: 'error', title: 'Could not load retailers', message: (e as Error).message });
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retailerLayerRequested, isMelonStaff, focusId]);

  const [filters, setFilters] = useState<MapFilters>({
    dateRange: timeRange,
    regions: [],
    countries: [],
    sources: [],
    layers: [],
    search: ''
  });

  const loading = false;
  const { addToast } = useToast();

  const visibleProjects = DataService.convertLayerDataToProjects(layers);

  const handleProjectSelect = (project: ProjectLocation) => {
    setSelectedProject(project);
    setSidebarView('details');
  };


  const handleLayerToggle = (layerId: string, visible?: boolean) => {
    setLayers(prev => prev.map(layer =>
      layer.id === layerId
        ? { ...layer, visible: visible !== undefined ? visible : !layer.visible }
        : layer
    ));
  };

  const handleLayerDelete = (layerId: string) => {
    setLayers(prev => prev.filter(layer => layer.id !== layerId));
    setImportedDatasets(prev => prev.filter(d => d.id !== layerId));
  };

  const handleLayerUpdate = (updatedLayer: Layer) => {
    setLayers(prev => prev.map(layer =>
      layer.id === updatedLayer.id ? updatedLayer : layer
    ));
  };

  const handleDataImport = (importData: any) => {
    try {
      if (!importData.data || importData.data.length === 0) {
        addToast({
          type: 'error',
          title: 'Import Failed',
          message: 'No valid data points found in the imported file.',
        });
        return;
      }

      const processedData = DataService.processImportedData(importData.data, importData.fileName);

      if (processedData.length === 0) {
        addToast({
          type: 'error',
          title: 'Import Failed',
          message: 'No valid coordinates found. Please check your CSV format.',
        });
        return;
      }

      const newLayer = DataService.createLayerFromData(processedData, importData.name, layers);

      setLayers(prev => [...prev, newLayer]);

      const importDataset = {
        id: newLayer.id,
        name: importData.name,
        data: processedData,
        rowCount: processedData.length
      };
      setImportedDatasets(prev => [...prev, importDataset]);

      addToast({
        type: 'success',
        title: 'Data Import Successful',
        message: `${importData.name} has been imported with ${processedData.length} data points.`,
      });
    } catch (error) {
      console.error('Import error:', error);
      addToast({
        type: 'error',
        title: 'Import Failed',
        message: 'An error occurred while importing the data.',
      });
    }
  };

  const handleExport = () => {
    const dataToExport = {
      projects: visibleProjects,
      filters: filters,
      layers: layers,
      datasets: importedDatasets,
      exportedAt: new Date().toISOString()
    };

    const dataStr = JSON.stringify(dataToExport, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `geospatial-data-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);

    addToast({
      type: 'success',
      title: 'Export Complete',
      message: 'Your geospatial data has been exported successfully.',
    });
  };

  const handleShare = async () => {
    const shareData = {
      title: 'Geospatial Intelligence Dashboard',
      text: `Interactive map with ${visibleProjects.length} data points`,
      url: window.location.href,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        addToast({
          type: 'success',
          title: 'Shared Successfully',
          message: 'Map link has been shared.',
        });
      } catch (err) {
      }
    } else {
      await navigator.clipboard.writeText(window.location.href);
      addToast({
        type: 'success',
        title: 'Link Copied',
        message: 'Map link has been copied to clipboard.',
      });
    }
  };

  const refreshData = () => {
    setLayers(prev => prev.map(layer =>
      layer.id === 'sample-malaria-data'
        ? { ...layer, data: [...SAMPLE_MALARIA_DATA], count: SAMPLE_MALARIA_DATA.length }
        : layer
    ));
    addToast({
      type: 'info',
      title: 'Data Refreshed',
      message: 'Latest data has been loaded from all sources.',
    });
  };

  const clearAllData = () => {
    setLayers([]);
    setImportedDatasets([]);
    setSelectedProject(null);
    setSidebarView('analytics');
    addToast({
      type: 'info',
      title: 'Map Cleared',
      message: 'All data has been removed from the map.',
    });
  };

  const loadSampleData = () => {
    const sampleLayer = DataService.createSampleLayer();

    setLayers([sampleLayer]);
    setImportedDatasets([]);
    setSelectedProject(null);
    setSidebarView('analytics');

    addToast({
      type: 'success',
      title: 'Sample Data Loaded',
      message: `Sample malaria surveillance data has been loaded (${SAMPLE_MALARIA_DATA.length} locations).`,
    });
  };

  return (
    <div className="h-full flex flex-col bg-surface overflow-hidden">
      <div className="bg-surface border-b border-gray-200 px-3 sm:px-8 py-3 sm:py-4 flex-shrink-0 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">
              Geospatial Intelligence
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              {layers.length} layers • {visibleProjects.length} points
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto scrollbar-none -mx-1 px-1 whitespace-nowrap">
            <div className="flex items-center gap-2 border-r border-gray-300 pr-3">
              <button
                onClick={() => setShowImportModal(true)}
                className="cursor-pointer px-3 py-2 text-sm font-medium text-green-600 hover:text-green-700 hover:bg-green-50 rounded-lg transition-colors flex items-center gap-1"
              >
                <Plus className="w-4 h-4" />
                Import
              </button>
              <button
                onClick={loadSampleData}
                className="cursor-pointer px-3 py-2 text-sm font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
              >
                Load Sample
              </button>
              <button
                onClick={clearAllData}
                className="cursor-pointer px-3 py-2 text-sm font-medium text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-1"
              >
                <Trash2 className="w-4 h-4" />
                Clear All
              </button>
            </div>

            <div className="flex items-center gap-2 pl-3">
              <button
                onClick={refreshData}
                className="cursor-pointer p-2.5 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
                title="Refresh Data"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsFullscreen(!isFullscreen)}
                className="cursor-pointer p-2.5 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
                title="Toggle Fullscreen"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
              <button
                onClick={handleShare}
                className="cursor-pointer p-2.5 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
                title="Share Map"
              >
                <Share2 className="w-4 h-4" />
              </button>
              <button
                onClick={handleExport}
                className="cursor-pointer p-2.5 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
                title="Export Data"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex relative overflow-hidden">
        <div className="flex-1 relative overflow-hidden">
          {loading ? (
            <div className="w-full h-full bg-gray-100 flex items-center justify-center">
              <div className="text-center">
                <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4" />
                <p className="text-gray-600 font-medium">Loading geographic data...</p>
              </div>
            </div>
          ) : (
            <InteractiveMap
              projects={visibleProjects}
              selectedProject={selectedProject}
              onProjectSelect={handleProjectSelect}
              showCoverage={showCoverage}
              showHeatmap={showHeatmap}
              onLoadSampleData={loadSampleData}
              onOpenImportModal={() => setShowImportModal(true)}
              focalPoint={focalLat && focalLng ? { lat: parseFloat(focalLat), lng: parseFloat(focalLng) } : undefined}
            />
          )}

          <LayerManager
            layers={layers}
            onLayerToggle={handleLayerToggle}
            onLayerDelete={handleLayerDelete}
            onLayerUpdate={handleLayerUpdate}
            onImportClick={() => setShowImportModal(true)}
            onLayerSelect={(layer) => {
              console.log('Layer selected for editing:', layer);
            }}
          />

          {loading && (
            <div className="absolute inset-0 bg-surface bg-opacity-75 flex items-center justify-center z-[2000]">
              <div className="text-center">
                <div className="w-8 h-8 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin mx-auto mb-2" />
                <p className="text-gray-600">Loading map data...</p>
              </div>
            </div>
          )}
        </div>

      </div>

      <ImportDataModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImport={handleDataImport}
      />
    </div>
  );
}