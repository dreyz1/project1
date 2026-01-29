import { useState } from 'react';
import { useSchedule } from '@/context/ScheduleContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Sparkles, AlertTriangle, CheckCircle, XCircle, Loader2, Dna, Settings, BarChart3, Wand2, ArrowRight, Clock, DoorOpen, Users, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { ScheduleEntry } from '@/types';
import { generateScheduleWithGA, ConflictInfo, GeneticConfig, autoResolveConflicts, getConflictSuggestions, ResolutionSuggestion, ConflictResolver } from '@/lib/geneticAlgorithm';

export default function GenerateSchedulePage() {
  const { teachers, subjects, rooms, sections, setSchedule, saveScheduleVersion } = useSchedule();
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentGeneration, setCurrentGeneration] = useState(0);
  const [bestFitness, setBestFitness] = useState(0);
  const [conflicts, setConflicts] = useState<ConflictInfo[]>([]);
  const [generatedSchedule, setGeneratedSchedule] = useState<ScheduleEntry[]>([]);
  const [generationStatus, setGenerationStatus] = useState<'idle' | 'generating' | 'success' | 'error'>('idle');
  const [convergenceHistory, setConvergenceHistory] = useState<number[]>([]);
  
  // Genetic Algorithm Configuration
  const [gaConfig, setGaConfig] = useState<Partial<GeneticConfig>>({
    populationSize: 100,
    generations: 150,
    mutationRate: 0.1,
    crossoverRate: 0.8,
  });
  const [yearLevelPriority, setYearLevelPriority] = useState(true);
  
  // Conflict resolution state
  const [showResolutionDialog, setShowResolutionDialog] = useState(false);
  const [selectedConflict, setSelectedConflict] = useState<ConflictInfo | null>(null);
  const [suggestions, setSuggestions] = useState<ResolutionSuggestion[]>([]);
  const [isResolving, setIsResolving] = useState(false);
  const [resolutionStats, setResolutionStats] = useState<{ resolved: number; remaining: number } | null>(null);

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const timeSlots = [
    '08:00-09:00',
    '09:00-10:00',
    '10:00-11:00',
    '11:00-12:00',
    '13:00-14:00',
    '14:00-15:00',
    '15:00-16:00',
    '16:00-17:00',
  ];

  const canGenerate = teachers.length > 0 && subjects.length > 0 && rooms.length > 0 && sections.length > 0;

  const generateSchedule = async () => {
    if (!canGenerate) {
      toast.error('Please add teachers, subjects, rooms, and sections before generating');
      return;
    }

    setIsGenerating(true);
    setGenerationStatus('generating');
    setProgress(0);
    setCurrentGeneration(0);
    setBestFitness(0);
    setConflicts([]);
    setConvergenceHistory([]);

    try {
      const result = await generateScheduleWithGA(
        {
          teachers,
          subjects,
          rooms,
          sections,
          days,
          timeSlots,
          yearLevelPriority,
        },
        gaConfig,
        (prog, gen, fitness) => {
          setProgress(prog);
          setCurrentGeneration(gen);
          setBestFitness(fitness);
        }
      );

      setGeneratedSchedule(result.schedule);
      setConflicts(result.conflicts);
      setConvergenceHistory(result.convergenceHistory);

      if (result.conflicts.length === 0) {
        setGenerationStatus('success');
        toast.success(`Schedule generated successfully! Fitness: ${(result.fitness * 100).toFixed(1)}%`);
      } else {
        setGenerationStatus('error');
        toast.warning(`Schedule generated with ${result.conflicts.length} conflicts`);
      }
    } catch (error) {
      console.error('Generation error:', error);
      toast.error('An error occurred during generation');
      setGenerationStatus('idle');
    } finally {
      setIsGenerating(false);
    }
  };

  const applySchedule = () => {
    setSchedule(generatedSchedule);
    // Automatically save a version when applying the schedule
    const versionName = `Generated ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}`;
    saveScheduleVersion(versionName, `Auto-generated schedule with ${generatedSchedule.length} entries. Fitness: ${(bestFitness * 100).toFixed(1)}%`, 'System (Auto-save)');
    toast.success('Schedule applied and version saved!');
    setGenerationStatus('idle');
    setGeneratedSchedule([]);
  };

  const autoResolve = async () => {
    toast.info('Running intelligent conflict resolution...');
    setIsResolving(true);
    
    try {
      // First, try the intelligent resolver
      const result = autoResolveConflicts(
        { teachers, subjects, rooms, sections, days, timeSlots, yearLevelPriority },
        generatedSchedule
      );
      
      if (result.resolvedCount > 0) {
        setGeneratedSchedule(result.schedule);
        setConflicts(result.remainingConflicts);
        setResolutionStats({ resolved: result.resolvedCount, remaining: result.remainingConflicts.length });
        
        if (result.remainingConflicts.length === 0) {
          setGenerationStatus('success');
          toast.success(`All ${result.resolvedCount} conflicts resolved!`);
        } else {
          toast.success(`Resolved ${result.resolvedCount} conflicts, ${result.remainingConflicts.length} remaining`);
        }
      } else {
        // If intelligent resolver couldn't help, try re-evolving
        toast.info('Running enhanced genetic optimization...');
        setIsGenerating(true);
        
        const gaResult = await generateScheduleWithGA(
          { teachers, subjects, rooms, sections, days, timeSlots, yearLevelPriority },
          {
            ...gaConfig,
            generations: 300,
            mutationRate: 0.2,
            populationSize: 200,
          },
          (prog, gen, fitness) => {
            setProgress(prog);
            setCurrentGeneration(gen);
            setBestFitness(fitness);
          }
        );

        setGeneratedSchedule(gaResult.schedule);
        setConflicts(gaResult.conflicts);
        setConvergenceHistory(gaResult.convergenceHistory);

        if (gaResult.conflicts.length === 0) {
          setGenerationStatus('success');
          toast.success('All conflicts resolved through re-evolution!');
        } else if (gaResult.conflicts.length < conflicts.length) {
          toast.info(`Reduced to ${gaResult.conflicts.length} conflicts`);
        } else {
          toast.warning('Could not reduce conflicts further');
        }
        setIsGenerating(false);
      }
    } catch (error) {
      console.error('Auto-resolve error:', error);
      toast.error('Auto-resolve failed');
    } finally {
      setIsResolving(false);
    }
  };

  const openConflictDetails = (conflict: ConflictInfo) => {
    // Add entry indices if not present
    const conflictWithIndices = { ...conflict };
    if (!conflictWithIndices.entryIndices) {
      const idx1 = generatedSchedule.findIndex(e => e.id === conflict.entries[0]);
      const idx2 = generatedSchedule.findIndex(e => e.id === conflict.entries[1]);
      conflictWithIndices.entryIndices = [idx1, idx2];
    }
    
    setSelectedConflict(conflictWithIndices);
    
    // Generate suggestions for this conflict
    const resolver = new ConflictResolver(
      { teachers, subjects, rooms, sections, days, timeSlots, yearLevelPriority },
      generatedSchedule
    );
    const conflictSuggestions = resolver.generateSuggestions(conflictWithIndices);
    setSuggestions(conflictSuggestions);
    setShowResolutionDialog(true);
  };

  const applySuggestion = (suggestion: ResolutionSuggestion) => {
    const resolver = new ConflictResolver(
      { teachers, subjects, rooms, sections, days, timeSlots, yearLevelPriority },
      generatedSchedule
    );
    
    const newSchedule = resolver.applySuggestion(suggestion);
    setGeneratedSchedule(newSchedule);
    
    // Re-detect conflicts
    const newResolver = new ConflictResolver(
      { teachers, subjects, rooms, sections, days, timeSlots, yearLevelPriority },
      newSchedule
    );
    const newConflicts = newResolver.detectConflicts();
    setConflicts(newConflicts);
    
    setShowResolutionDialog(false);
    setSelectedConflict(null);
    setSuggestions([]);
    
    if (newConflicts.length === 0) {
      setGenerationStatus('success');
      toast.success('All conflicts resolved!');
    } else {
      toast.success(`Applied fix. ${newConflicts.length} conflicts remaining.`);
    }
  };

  const getConflictIcon = (type: string) => {
    switch (type) {
      case 'teacher': return <Users className="w-4 h-4" />;
      case 'room': return <DoorOpen className="w-4 h-4" />;
      case 'section': return <Users className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  const getEntryDetails = (entryId: string) => {
    const entry = generatedSchedule.find(e => e.id === entryId);
    if (!entry) return null;
    
    const teacher = teachers.find(t => t.id === entry.teacherId);
    const subject = subjects.find(s => s.id === entry.subjectId);
    const room = rooms.find(r => r.id === entry.roomId);
    const section = sections.find(s => s.id === entry.sectionId);
    
    return { entry, teacher, subject, room, section };
  };

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold font-['Space_Grotesk'] flex items-center gap-3">
          <Dna className="w-8 h-8 text-accent" />
          Generate Schedule
        </h1>
        <p className="text-muted-foreground mt-1">
          Genetic Algorithm-powered timetable optimization with year-level bulking
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-2">
          <CardHeader>
            <CardTitle className="font-['Space_Grotesk'] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-accent" />
              Generation Control
            </CardTitle>
            <CardDescription>Configure and start schedule generation</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <Tabs defaultValue="resources">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="resources">Resources</TabsTrigger>
                <TabsTrigger value="algorithm" className="flex items-center gap-1">
                  <Settings className="w-3 h-3" />
                  Algorithm
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="resources" className="space-y-4 mt-4">
                <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                  <span className="font-medium">Teachers</span>
                  <Badge variant={teachers.length > 0 ? 'default' : 'secondary'}>
                    {teachers.length} added
                  </Badge>
                </div>
                <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                  <span className="font-medium">Subjects</span>
                  <Badge variant={subjects.length > 0 ? 'default' : 'secondary'}>
                    {subjects.length} added
                  </Badge>
                </div>
                <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                  <span className="font-medium">Rooms</span>
                  <Badge variant={rooms.length > 0 ? 'default' : 'secondary'}>{rooms.length} added</Badge>
                </div>
                <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                  <span className="font-medium">Sections</span>
                  <Badge variant={sections.length > 0 ? 'default' : 'secondary'}>
                    {sections.length} added
                  </Badge>
                </div>
              </TabsContent>
              
              <TabsContent value="algorithm" className="space-y-5 mt-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label className="font-medium">Year-Level Priority</Label>
                    <p className="text-xs text-muted-foreground">Schedule 1st to 4th year in order</p>
                  </div>
                  <Switch
                    checked={yearLevelPriority}
                    onCheckedChange={setYearLevelPriority}
                  />
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="font-medium">Population Size</Label>
                    <span className="text-sm font-mono text-muted-foreground">{gaConfig.populationSize}</span>
                  </div>
                  <Slider
                    value={[gaConfig.populationSize || 100]}
                    onValueChange={([val]) => setGaConfig({ ...gaConfig, populationSize: val })}
                    min={50}
                    max={200}
                    step={10}
                  />
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="font-medium">Generations</Label>
                    <span className="text-sm font-mono text-muted-foreground">{gaConfig.generations}</span>
                  </div>
                  <Slider
                    value={[gaConfig.generations || 150]}
                    onValueChange={([val]) => setGaConfig({ ...gaConfig, generations: val })}
                    min={50}
                    max={500}
                    step={25}
                  />
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="font-medium">Mutation Rate</Label>
                    <span className="text-sm font-mono text-muted-foreground">{((gaConfig.mutationRate || 0.1) * 100).toFixed(0)}%</span>
                  </div>
                  <Slider
                    value={[(gaConfig.mutationRate || 0.1) * 100]}
                    onValueChange={([val]) => setGaConfig({ ...gaConfig, mutationRate: val / 100 })}
                    min={1}
                    max={30}
                    step={1}
                  />
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="font-medium">Crossover Rate</Label>
                    <span className="text-sm font-mono text-muted-foreground">{((gaConfig.crossoverRate || 0.8) * 100).toFixed(0)}%</span>
                  </div>
                  <Slider
                    value={[(gaConfig.crossoverRate || 0.8) * 100]}
                    onValueChange={([val]) => setGaConfig({ ...gaConfig, crossoverRate: val / 100 })}
                    min={50}
                    max={100}
                    step={5}
                  />
                </div>
              </TabsContent>
            </Tabs>

            {!canGenerate && (
              <Alert>
                <AlertTriangle className="w-4 h-4" />
                <AlertDescription>
                  Please add at least one teacher, subject, room, and section to generate a schedule.
                </AlertDescription>
              </Alert>
            )}

            <Button
              onClick={generateSchedule}
              disabled={!canGenerate || isGenerating}
              className="w-full h-12 text-base font-semibold gap-2"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Evolving... Gen {currentGeneration}
                </>
              ) : (
                <>
                  <Dna className="w-5 h-5" />
                  Start Genetic Algorithm
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        <Card className="border-2">
          <CardHeader>
            <CardTitle className="font-['Space_Grotesk'] flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Evolution Progress
            </CardTitle>
            <CardDescription>Real-time genetic algorithm metrics</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {generationStatus === 'idle' && (
              <div className="text-center py-12 text-muted-foreground">
                <Dna className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <p>Ready to evolve optimal schedule</p>
                <p className="text-sm mt-2">Configure parameters and start the algorithm</p>
                <div className="mt-4 p-4 bg-muted/50 rounded-lg text-xs text-left space-y-2">
                  <p><strong>How it works:</strong></p>
                  <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                    <li>Creates a population of random schedules</li>
                    <li>Evaluates fitness (fewer conflicts = higher fitness)</li>
                    <li>Selects best schedules for reproduction</li>
                    <li>Applies crossover and mutation operators</li>
                    <li>Repeats until optimal schedule found</li>
                  </ul>
                </div>
              </div>
            )}

            {generationStatus === 'generating' && (
              <div className="space-y-4">
                <div className="text-center">
                  <div className="relative inline-block">
                    <Dna className="w-12 h-12 mx-auto mb-4 text-accent animate-pulse" />
                  </div>
                  <p className="font-semibold">Evolving Population...</p>
                  <p className="text-sm text-muted-foreground">Generation {currentGeneration} / {gaConfig.generations}</p>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Evolution Progress</span>
                    <span className="font-mono">{Math.round(progress)}%</span>
                  </div>
                  <Progress value={progress} className="h-2" />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-muted rounded-lg text-center">
                    <p className="text-2xl font-bold font-mono text-accent">{(bestFitness * 100).toFixed(1)}%</p>
                    <p className="text-xs text-muted-foreground">Best Fitness</p>
                  </div>
                  <div className="p-3 bg-muted rounded-lg text-center">
                    <p className="text-2xl font-bold font-mono">{currentGeneration}</p>
                    <p className="text-xs text-muted-foreground">Generation</p>
                  </div>
                </div>
                
                {convergenceHistory.length > 10 && (
                  <div className="p-3 bg-muted/50 rounded-lg">
                    <p className="text-xs font-medium mb-2">Fitness Trend</p>
                    <div className="h-12 flex items-end gap-0.5">
                      {convergenceHistory.slice(-30).map((fitness, i) => (
                        <div
                          key={i}
                          className="flex-1 bg-accent/60 rounded-t"
                          style={{ height: `${fitness * 100}%` }}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {generationStatus === 'success' && (
              <div className="space-y-4">
                <div className="text-center">
                  <CheckCircle className="w-12 h-12 mx-auto mb-4 text-green-500" />
                  <p className="font-semibold text-lg">Evolution Complete!</p>
                  <p className="text-sm text-muted-foreground">
                    {generatedSchedule.length} classes scheduled in {convergenceHistory.length} generations
                  </p>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-green-500/10 rounded-lg text-center border border-green-500/20">
                    <p className="text-2xl font-bold font-mono text-green-600">{(bestFitness * 100).toFixed(1)}%</p>
                    <p className="text-xs text-muted-foreground">Final Fitness</p>
                  </div>
                  <div className="p-3 bg-muted rounded-lg text-center">
                    <p className="text-2xl font-bold font-mono">{generatedSchedule.length}</p>
                    <p className="text-xs text-muted-foreground">Classes</p>
                  </div>
                </div>
                
                <Button onClick={applySchedule} className="w-full gap-2">
                  <CheckCircle className="w-4 h-4" />
                  Apply Schedule
                </Button>
              </div>
            )}

            {generationStatus === 'error' && (
              <div className="space-y-4">
                <div className="text-center">
                  <XCircle className="w-12 h-12 mx-auto mb-4 text-destructive" />
                  <p className="font-semibold text-lg">Conflicts Detected</p>
                  <p className="text-sm text-muted-foreground">
                    {conflicts.length} conflicts after {convergenceHistory.length} generations
                  </p>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-destructive/10 rounded-lg text-center border border-destructive/20">
                    <p className="text-2xl font-bold font-mono text-destructive">{conflicts.length}</p>
                    <p className="text-xs text-muted-foreground">Conflicts</p>
                  </div>
                  <div className="p-3 bg-muted rounded-lg text-center">
                    <p className="text-2xl font-bold font-mono">{(bestFitness * 100).toFixed(1)}%</p>
                    <p className="text-xs text-muted-foreground">Fitness</p>
                  </div>
                </div>
                
                <div className="flex gap-3">
                  <Button onClick={autoResolve} variant="outline" className="flex-1 gap-2" disabled={isGenerating || isResolving}>
                    {isGenerating || isResolving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Wand2 className="w-4 h-4" />
                    )}
                    Auto-Resolve
                  </Button>
                  <Button onClick={applySchedule} className="flex-1 gap-2">
                    Apply Anyway
                  </Button>
                </div>
                
                {resolutionStats && (
                  <Alert className="border-green-200 bg-green-50/50">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <AlertDescription className="text-sm">
                      Resolved {resolutionStats.resolved} conflicts automatically. 
                      {resolutionStats.remaining > 0 && ` ${resolutionStats.remaining} require manual review.`}
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {conflicts.length > 0 && (
        <Card className="border-2 border-destructive/50">
          <CardHeader>
            <CardTitle className="font-['Space_Grotesk'] flex items-center justify-between">
              <div className="flex items-center gap-2 text-destructive">
                <AlertTriangle className="w-5 h-5" />
                Detected Conflicts ({conflicts.length})
              </div>
              <Button 
                onClick={autoResolve} 
                size="sm" 
                variant="outline" 
                className="gap-2"
                disabled={isResolving || isGenerating}
              >
                {isResolving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Wand2 className="w-4 h-4" />
                )}
                Auto-Resolve All
              </Button>
            </CardTitle>
            <CardDescription>
              Click on a conflict to see resolution suggestions or use auto-resolve
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {conflicts.slice(0, 10).map((conflict, index) => (
                <Alert 
                  key={index} 
                  variant="destructive" 
                  className="py-2 cursor-pointer hover:bg-destructive/10 transition-colors"
                  onClick={() => openConflictDetails(conflict)}
                >
                  <AlertDescription className="text-sm flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge 
                        variant="outline" 
                        className={`shrink-0 text-xs flex items-center gap-1 ${
                          conflict.type === 'teacher' ? 'border-orange-500 text-orange-600' :
                          conflict.type === 'room' ? 'border-blue-500 text-blue-600' :
                          conflict.type === 'section' ? 'border-purple-500 text-purple-600' :
                          'border-gray-500 text-gray-600'
                        }`}
                      >
                        {getConflictIcon(conflict.type)}
                        {conflict.type}
                      </Badge>
                      <span>{conflict.description}</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground" />
                  </AlertDescription>
                </Alert>
              ))}
              {conflicts.length > 10 && (
                <p className="text-sm text-muted-foreground text-center py-2">
                  ...and {conflicts.length - 10} more conflicts
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Conflict Resolution Dialog */}
      <Dialog open={showResolutionDialog} onOpenChange={setShowResolutionDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wand2 className="w-5 h-5 text-accent" />
              Resolve Conflict
            </DialogTitle>
            <DialogDescription>
              {selectedConflict?.description}
            </DialogDescription>
          </DialogHeader>
          
          {selectedConflict && (
            <div className="space-y-4">
              {/* Conflicting Entries Details */}
              <div className="grid grid-cols-2 gap-4">
                {selectedConflict.entries.map((entryId, idx) => {
                  const details = getEntryDetails(entryId);
                  if (!details) return null;
                  
                  return (
                    <div key={entryId} className="p-3 rounded-lg border bg-muted/30">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="outline" className="text-xs">Entry {idx + 1}</Badge>
                      </div>
                      <div className="space-y-1 text-sm">
                        <p><span className="text-muted-foreground">Subject:</span> {details.subject?.name || 'N/A'}</p>
                        <p><span className="text-muted-foreground">Teacher:</span> {details.teacher?.name || 'N/A'}</p>
                        <p><span className="text-muted-foreground">Room:</span> {details.room?.name || 'N/A'}</p>
                        <p><span className="text-muted-foreground">Section:</span> {details.section?.name || 'N/A'}</p>
                        <p><span className="text-muted-foreground">Time:</span> {details.entry.day} {details.entry.startTime}-{details.entry.endTime}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
              
              {/* Resolution Suggestions */}
              <div>
                <h4 className="font-medium mb-3 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-accent" />
                  Suggested Fixes
                </h4>
                <ScrollArea className="h-[200px]">
                  {suggestions.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p>No automatic suggestions available.</p>
                      <p className="text-xs mt-1">Try re-evolving with different parameters.</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {suggestions.map((suggestion, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-lg border hover:border-accent hover:bg-accent/5 cursor-pointer transition-all"
                          onClick={() => applySuggestion(suggestion)}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              {suggestion.type === 'change_time' && <Clock className="w-4 h-4 text-blue-500" />}
                              {suggestion.type === 'change_room' && <DoorOpen className="w-4 h-4 text-green-500" />}
                              {suggestion.type === 'change_day' && <RefreshCw className="w-4 h-4 text-orange-500" />}
                              <span className="text-sm font-medium">{suggestion.description}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="text-xs">
                                {Math.round(suggestion.confidence * 100)}% confidence
                              </Badge>
                              <ArrowRight className="w-4 h-4 text-accent" />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowResolutionDialog(false)}>
              Cancel
            </Button>
            <Button onClick={autoResolve} className="gap-2" disabled={isResolving}>
              {isResolving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
              Auto-Resolve This Conflict
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Year Level Info */}
      {yearLevelPriority && sections.length > 0 && (
        <Card className="border-2">
          <CardHeader>
            <CardTitle className="font-['Space_Grotesk'] text-lg">Year Level Bulking</CardTitle>
            <CardDescription>
              Scheduling priority: 1st Year → 2nd Year → 3rd Year → 4th Year (upper years get morning slots)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((year) => {
                const yearSections = sections.filter((s) => {
                  // Use yearLevel field if available, otherwise try to extract from name/grade
                  if (s.yearLevel) return s.yearLevel === year;
                  const match = s.name.match(/^(\d)/);
                  const gradeMatch = s.grade?.match(/(\d+)/);
                  const sectionYear = match ? parseInt(match[1]) : gradeMatch ? parseInt(gradeMatch[1]) : 1;
                  return sectionYear === year;
                });
                const yearColors = ['bg-blue-500/10 border-blue-200', 'bg-green-500/10 border-green-200', 'bg-orange-500/10 border-orange-200', 'bg-purple-500/10 border-purple-200'];
                const textColors = ['text-blue-600', 'text-green-600', 'text-orange-600', 'text-purple-600'];
                return (
                  <div key={year} className={`p-4 rounded-lg text-center border ${yearColors[year - 1]}`}>
                    <p className={`text-2xl font-bold font-mono ${textColors[year - 1]}`}>{yearSections.length}</p>
                    <p className="text-xs text-muted-foreground">{year === 1 ? '1st' : year === 2 ? '2nd' : year === 3 ? '3rd' : '4th'} Year</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {yearSections.map(s => s.name).slice(0, 3).join(', ')}
                      {yearSections.length > 3 && '...'}
                    </p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
